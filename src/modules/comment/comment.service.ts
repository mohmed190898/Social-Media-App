import mongoose, { mongo, UpdateQuery } from 'mongoose';
import { BadException, NotFoundException, UnAuthorizedException } from '../../common/exception';
import { IComment, IPaginate, IUser } from '../../common/interface';
import { IFile } from '../../common/types';
import { HUser } from '../../DB/model';
import { CommentRepository, PostRepository, UserRepository } from '../../common/repository';
import { CloudService, cloudServiceInstance } from '../../common/service';
import { createOtp, ToObjectId } from '../../common/utilis';
import { PrivacyEnum } from '../../common/enum';
import { createCommentDto, ReactDto, replyCommentDto, updateCommentDto } from './dto/comment.dto';
import { ListDto, updatePostDto } from '../post/dto/post.dto';
import { postService, PostService } from '../post';

export class CommentService {
    private readonly cloudService: CloudService
    private readonly commentRepository: CommentRepository
    private readonly userRepository: UserRepository
    private readonly postService: PostService
    constructor() {
        this.cloudService = cloudServiceInstance;
        this.commentRepository = new CommentRepository();
        this.userRepository = new UserRepository();
        this.postService = postService;
    }


    async getAllPosts(user: HUser) {
        const posts = await this.commentRepository.find({
            filter: { createdBy: user._id }
        })
        return posts;
    }

    async createComment({ postId, content, mentions }: createCommentDto['body'], user: HUser, files?: IFile[]): Promise<IComment> {
        const post = await this.postService.getPost(postId, user);

        const assetsId = createOtp();
        let attachments: string[] = [];
        // check if all mentions are exist in DB or not
        if (mentions?.length && (await this.userRepository.find({ filter: { _id: { $in: mentions } } })).length != mentions.length) {
            throw new NotFoundException("some of mentioned account not exist ")
        }
        if (files?.length) {
            attachments = await this.cloudService.uploadAssets({ files, path: `Post/${post.folderId}/comments/${assetsId}` })
        }
        const comment = await this.commentRepository.createOne({
            data: {
                postId,
                content,
                attachments,
                createdBy: user._id,
                mentions,
                assetsId
            }

        })
        return comment.toJSON();
    }
    async reply({ commentId, postId, content, mentions }: replyCommentDto['body'], user: HUser, files?: IFile[]): Promise<IComment> {
        const parentComment = await this.commentRepository.findOne({
            filter: {
                _id: commentId
            }
        })
        if (!parentComment) { throw new NotFoundException("FAil to find matching comment") }
        const assetsId = createOtp();
        let attachments: string[] = [];
        // check if all mentions are exist in DB or not
        if (mentions?.length && (await this.userRepository.find({ filter: { _id: { $in: mentions } } })).length != mentions.length) {
            throw new NotFoundException("some of mentioned account not exist ")
        }
        if (files?.length) {
            attachments = await this.cloudService.uploadAssets({ files, path: `Post/${postId.toString()}/comments/${parentComment.assetsId}` })
        }
        const comment = await this.commentRepository.createOne({
            data: {
                commentId,
                postId,
                content,
                attachments,
                createdBy: user._id,
                mentions,
                assetsId
            }

        })
        return parentComment.toJSON();
    }
    //     async react(user: HUser, { commentId }: ReactDto['params'], { emoji }: ReactDto['body']): Promise<IComment> {
    //         const comment = await this.commentRepository.findOneAndUpdate({
    //             filter: {
    //                 _id: commentId,
    //                 ...this.getPrivacy(user),
    //             },
    //             update: [
    //                 {
    //                     $set: {
    //                         reactions: {
    //                             // let make us able to create temoprary vars to perform our equations
    //                             $let: {
    //                                 vars: {
    //                                     // temp array to hold and return  user Reaction 
    //                                     // to handle it in the next stage
    //                                     userReactions: {
    //                                         $filter: {
    //                                             input: {
    //                                                 $ifNull: ["$reactions", []]
    //                                             },
    //                                             as: "item",
    //                                             // condition return array with length if user reacted before
    //                                             cond: { $eq: ["$$item.createdBy", user._id] }
    //                                         }
    //                                     } // empty or has length[] [{}]
    //                                 },
    //                                 // the next stage to deal with array
    //                                 in: {
    //                                     $cond: [
    //                                         // check if user already made reaction
    //                                         { $gt: [{ $size: "$$userReactions" }, 0] },
    //                                         // if true then check if he insert new emoji or change to new one
    //                                         {
    //                                             $cond: [
    //                                                 // check if the user insert the same emoji
    //                                                 { $eq: [{ $first: "$$userReactions.emoji" }, emoji] },
    //                                                 // if true then delete it
    //                                                 {
    //                                                     $filter: {
    //                                                         input: "$reactions",
    //                                                         as: "item",
    //                                                         cond: { $ne: ["$$item.createdBy", user._id] }
    //                                                     }
    //                                                 },
    //                                                 // else then change it
    //                                                 {
    //                                                     $map: {
    //                                                         input: "$reactions",
    //                                                         as: "item",
    //                                                         in: {
    //                                                             $cond: [
    //                                                                 { $eq: ["$$item.createdBy", user._id] },
    //                                                                 {
    //                                                                     $mergeObjects: [
    //                                                                         "$$item",
    //                                                                         {
    //                                                                             emoji,
    //                                                                             updatedAt: "$$NOW"
    //                                                                         }
    //                                                                     ]
    //                                                                 },
    //                                                                 "$$item"
    //                                                             ]
    //                                                         }
    //                                                     }
    //                                                 }
    //                                             ]
    //                                         },
    //                                         // else then add it
    //                                         {
    //                                             $concatArrays: [
    //                                                 "$reactions",
    //                                                 [
    //                                                     {
    //                                                         createdBy: user._id,
    //                                                         emoji,
    //                                                         createdAt: "$$NOW",
    //                                                         updatedAt: "$$NOW"
    //                                                     }
    //                                                 ]
    //                                             ]
    //                                         },
    //                                     ]
    //                                 }
    //                             }
    //                         }
    //                     }
    //                 }]
    //         })
    //         if (!comment) {
    //             throw new NotFoundException("failed to find comment")
    //         }
    //         return comment.toJSON();
    //     }

    //     async changeReact({ commentId }: ReactDto['params'], user: HUser, { emoji }: ReactDto['body']): Promise<IComment> {
    //         const comment = await this.commentRepository.findOneAndUpdate({
    //             filter: {
    //                 _id: commentId,
    //                 ...this.getPrivacy(user),
    //                 "reactions.createdBy": user._id,
    //                 "reactions.emoji": { $ne: emoji }
    //             },
    //             update: {
    //                 "reactions.$.emoji": emoji
    //             }
    //         })
    //         if (!comment) {
    //             throw new NotFoundException("failed to find comment")
    //         }
    //         return comment.toJSON();
    //     }
    //     async removeReact({ commentId }: ReactDto['params'], user: HUser, { emoji }: ReactDto['body']): Promise<IComment> {
    //         const comment = await this.commentRepository.findOneAndUpdate({
    //             filter: {
    //                 _id: commentId,
    //                 ...this.getPrivacy(user),
    //                 "reactions.createdBy": user._id,
    //                 "reactions.emoji": emoji
    //             },
    //             update: {
    //                 $pull: {
    //                     reactions: { createdBy: user._id }
    //                 }
    //             }
    //         })
    //         if (!comment) {
    //             throw new NotFoundException("failed to find comment")
    //         }
    //         return comment.toJSON();
    //     }
    // }
}

export const commentService = new CommentService();
