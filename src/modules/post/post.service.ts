import { react } from './post.validation';
import mongoose, { mongo, UpdateQuery } from 'mongoose';
import { PostRepository } from './../../common/repository/post.repository';
import { createPostDto, ListDto, ReactDto, updatePostDto } from './dto/post.dto';
import { BadException, NotFoundException, UnAuthorizedException } from '../../common/exception';
import { IPaginate, IPost, IUser } from '../../common/interface';
import { IFile } from '../../common/types';
import { HPost, HUser } from '../../DB/model';
import { UserRepository } from '../../common/repository';
import { CloudService, cloudServiceInstance } from '../../common/service';
import { createOtp, ToObjectId } from '../../common/utilis';
import { PrivacyEnum } from '../../common/enum';

export class PostService {
    private readonly cloudService: CloudService
    private readonly postRepository: PostRepository
    private readonly userRepository: UserRepository
    constructor() {
        this.cloudService = cloudServiceInstance;
        this.postRepository = new PostRepository();
        this.userRepository = new UserRepository();
    }
    async createNewPost({ allowShare, privacy, content, mentions }: createPostDto['body'], user: HUser, files?: IFile[]): Promise<IPost> {
        const folderId = createOtp();
        let attachments: string[] = [];
        // check if all mentions are exist in DB or not
        if (mentions?.length && (await this.userRepository.find({ filter: { _id: { $in: mentions } } })).length != mentions.length) {
            throw new NotFoundException("some of mentioned account not exist ")
        }
        if (files?.length) {
            attachments = await this.cloudService.uploadAssets({ files, path: `Post/${folderId}` })
        }
        const post = await this.postRepository.createOne({
            data: {
                folderId,
                content,
                attachments,
                allowShare,
                createdBy: user._id,
                mentions,
                privacy
            }

        })
        return post;
    }

    async getAllPosts(user: HUser) {
        const posts = await this.postRepository.find({
            filter: { createdBy: user._id }
        })
        return posts;
    }
    async getPost(postId: string, user: HUser): Promise<HPost> {
        const post = await this.postRepository.findOne({
            filter: { _id: postId, ...this.getPrivacy(user) }
        })
        if (!post) {
            throw new NotFoundException("Invalid Post ID")
        }
        return post;
    }

    getPrivacy(user: HUser) {

        return {
            $or: [
                { privacy: PrivacyEnum.PUBLIC },
                { privacy: PrivacyEnum.ONLY_ME, createdBy: user._id },
                { privacy: PrivacyEnum.FRIENDS, createdBy: { $in: [user._id, ...(user.friends ?? [])] } }
            ]
        }
    }
    async list(user: HUser, { limit, page, search }: ListDto['query']): Promise<IPaginate<IPost>> {
        return await this.postRepository.paginate({
            filter: {
                ...this.getPrivacy(user)
            },
            options: {
                populate: [{
                    path: "comments",
                    match: { commentId: { $exists: false } },
                    populate: [{ path: "replies" }]
                }]
            },
            page: page ?? 1,
            limit: limit ?? 5
        })
    }

    async getPostById(postId: string, userId: mongoose.Types.ObjectId) {
        if (!mongoose.Types.ObjectId.isValid(postId)) {
            throw new BadException("Invalid Post ID");
        }
        const post = await this.postRepository.findOne({
            filter: {
                createdBy: userId,
                _id: new mongoose.Types.ObjectId(postId)
            }
        })
        console.log({ userId, postId })
        console.log({ post })
        if (!post) {
            throw new UnAuthorizedException("post not found or you aren't authorized to do this request")
        }
        return post;
    }
    async deletePostById(postId: string, userId: mongoose.Types.ObjectId) {
        if (!mongoose.Types.ObjectId.isValid(postId)) {
            throw new BadException("Invalid Post ID");
        }
        const post = await this.postRepository.findOneAndDelete({
            filter: {
                createdBy: userId,
                _id: new mongoose.Types.ObjectId(postId)
            }
        })
        console.log(`delted post ${post}`)
        if (!post) {
            throw new NotFoundException("Post not found")
        }
        return post;
    }
    // async updatePost(updateData: UpdateQuery<IPost>, postId: string, userId: mongoose.Types.ObjectId) {
    //     if (!mongoose.Types.ObjectId.isValid(postId)) {
    //         throw new BadException("Invalid Post ID");
    //     }
    //     const post = await this.postRepository.findOneAndUpdate({
    //         filter: {
    //             createdBy: userId,
    //             _id: new mongoose.Types.ObjectId(postId)
    //         },
    //         update: {
    //             $set: updateData
    //         }
    //     })
    //     if (!post) {
    //         throw new NotFoundException("Post not found")
    //     }
    //     return post;
    // }

    async updatePost({ postId }: updatePostDto['params'], {
        removeAttachments = [], removeMentions = [],
        allowShare, privacy, content, mentions = []
    }: updatePostDto['body'], user: HUser, files: IFile[] = []): Promise<IPost> {
        // check if post exist
        const post = await this.postRepository.findOne({
            filter: { _id: postId, createdBy: user._id }
        })
        if (!post) { throw new NotFoundException("Invalid Post ID") }
        // check if all mentions are exist in DB or not
        if (mentions?.length && (await this.userRepository.find({
            filter: { _id: { $in: mentions } }
        })).length != mentions.length) { throw new NotFoundException("some of mentioned account not exist ") }

        removeAttachments = removeAttachments.filter(ele => post.attachments?.includes(ele));
        const postAttachmentsLength = (post.attachments?.length ?? 0) + files.length - removeAttachments.length;
        if (postAttachmentsLength > 3) {
            throw new BadException("post cann't hold more than 3 files")
        }
        const postContent = content ?? post.content ?? "";
        if (!postContent.length && postAttachmentsLength < 1) {
            throw new BadException("post Cann't be empty")
        }
        let newAttachments: string[] = [];
        if (files.length) {
            newAttachments = await this.cloudService.uploadAssets({ files, path: `Post/${post.folderId}` })
        }
        const udpatedPost = await this.postRepository.findOneAndUpdate({
            filter: {
                _id: postId,
                createdBy: user._id,
                $expr: {
                    $lte: [
                        {
                            $size: {
                                $setUnion: [
                                    {
                                        $setDifference: [
                                            "$attachments",
                                            removeAttachments
                                        ]
                                    },
                                    newAttachments
                                ]
                            }
                        },
                        3,
                    ]
                }
            },
            update: [
                {
                    $set: {
                        content: postContent,
                        allowShare: allowShare ?? post.allowShare,
                        privacy: privacy ?? post.privacy,
                        mentions: {
                            $setUnion: [
                                {
                                    $setDifference: [
                                        "$mentions",
                                        removeMentions.map(ele => ToObjectId(ele))
                                    ]
                                },
                                mentions.map(ele => ToObjectId(ele))
                            ]
                        },
                        attachments: {
                            $setUnion: [
                                {
                                    $setDifference: [
                                        "$attachments",
                                        removeAttachments
                                    ]
                                },
                                newAttachments
                            ]
                        }
                    }
                }
            ]
        })

        if (!udpatedPost) {
            if (!newAttachments?.length) {
                await this.cloudService.deleteAssets({ Keys: newAttachments })
            }
            throw new NotFoundException("Invalid post")
        }
        if (!removeAttachments?.length) {
            await this.cloudService.deleteAssets({ Keys: removeAttachments })
        }
        return udpatedPost;
    }


    async react(user: HUser, { postId }: ReactDto['params'], { emoji }: ReactDto['body']): Promise<IPost> {
        const post = await this.postRepository.findOneAndUpdate({
            filter: {
                _id: postId,
                ...this.getPrivacy(user),
            },
            update: [
                {
                    $set: {
                        reactions: {
                            // let make us able to create temoprary vars to perform our equations
                            $let: {
                                vars: {
                                    // temp array to hold and return  user Reaction 
                                    // to handle it in the next stage
                                    userReactions: {
                                        $filter: {
                                            input: {
                                                $ifNull: ["$reactions", []]
                                            },
                                            as: "item",
                                            // condition return array with length if user reacted before
                                            cond: { $eq: ["$$item.createdBy", user._id] }
                                        }
                                    } // empty or has length[] [{}]
                                },
                                // the next stage to deal with array
                                in: {
                                    $cond: [
                                        // check if user already made reaction
                                        { $gt: [{ $size: "$$userReactions" }, 0] },
                                        // if true then check if he insert new emoji or change to new one
                                        {
                                            $cond: [
                                                // check if the user insert the same emoji
                                                { $eq: [{ $first: "$$userReactions.emoji" }, emoji] },
                                                // if true then delete it
                                                {
                                                    $filter: {
                                                        input: "$reactions",
                                                        as: "item",
                                                        cond: { $ne: ["$$item.createdBy", user._id] }
                                                    }
                                                },
                                                // else then change it
                                                {
                                                    $map: {
                                                        input: "$reactions",
                                                        as: "item",
                                                        in: {
                                                            $cond: [
                                                                { $eq: ["$$item.createdBy", user._id] },
                                                                {
                                                                    $mergeObjects: [
                                                                        "$$item",
                                                                        {
                                                                            emoji,
                                                                            updatedAt: "$$NOW"
                                                                        }
                                                                    ]
                                                                },
                                                                "$$item"
                                                            ]
                                                        }
                                                    }
                                                }
                                            ]
                                        },
                                        // else then add it
                                        {
                                            $concatArrays: [
                                                "$reactions",
                                                [
                                                    {
                                                        createdBy: user._id,
                                                        emoji,
                                                        createdAt: "$$NOW",
                                                        updatedAt: "$$NOW"
                                                    }
                                                ]
                                            ]
                                        },
                                    ]
                                }
                            }
                        }
                    }
                }]
        })
        if (!post) {
            throw new NotFoundException("failed to find post")
        }
        return post.toJSON();
    }

    async changeReact({ postId }: ReactDto['params'], user: HUser, { emoji }: ReactDto['body']): Promise<IPost> {
        const post = await this.postRepository.findOneAndUpdate({
            filter: {
                _id: postId,
                ...this.getPrivacy(user),
                "reactions.createdBy": user._id,
                "reactions.emoji": { $ne: emoji }
            },
            update: {
                "reactions.$.emoji": emoji
            }
        })
        if (!post) {
            throw new NotFoundException("failed to find post")
        }
        return post.toJSON();
    }
    async removeReact({ postId }: ReactDto['params'], user: HUser, { emoji }: ReactDto['body']): Promise<IPost> {
        const post = await this.postRepository.findOneAndUpdate({
            filter: {
                _id: postId,
                ...this.getPrivacy(user),
                "reactions.createdBy": user._id,
                "reactions.emoji": emoji
            },
            update: {
                $pull: {
                    reactions: { createdBy: user._id }
                }
            }
        })
        if (!post) {
            throw new NotFoundException("failed to find post")
        }
        return post.toJSON();
    }



}
export const postService = new PostService();


/*
Implement the following endpoints:
•	Create Post: Authenticated users can create a new post.
•	Get All Posts: Retrieve all posts created by the logged-in user.
•	Get Single Post: a specific post by Retrieve its ID.
•	Update Post: Only the post owner can update their post.
•	Delete Post: Only the post owner can delete their post.

*/