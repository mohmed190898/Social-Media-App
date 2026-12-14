import mongoose, { mongo, Mongoose } from "mongoose";
import { FriendRequestEnum, LogOutEnum } from "../../common/enum";
import { BadException, ConflictException, NotFoundException } from "../../common/exception";
import { IUser } from "../../common/interface";
import { FriendRequestRepository, UserRepository } from "../../common/repository";
import { cacheService, CacheService, JwtPayloadType, tokenService, TokenService } from "../../common/service";
import { CloudService, cloudServiceInstance } from "../../common/service/cloud.service";
import { IFile } from "../../common/types";
import { ACCESS_TOKEN_EXPIRES_IN } from "../../config";
import { HUser } from "../../DB/model";
import { AcceptFriendRequestDto, SendFriendRequest, UnFriendDto } from "./dto/user.dto";

export class UserService {
    private readonly cacheService: CacheService
    private readonly userRepository: UserRepository
    private readonly friendRequestRepository: FriendRequestRepository
    private readonly tokenService: TokenService
    private readonly cloudService: CloudService
    constructor() {
        this.cacheService = cacheService;
        this.userRepository = new UserRepository();
        this.friendRequestRepository = new FriendRequestRepository();
        this.tokenService = tokenService;
        this.cloudService = cloudServiceInstance;
    }
    // async update(user, data) {
    //     const account = await findByIdAndUpdate({
    //         id: user._id,
    //         update: data
    //     })
    //     return account
    // }
    async profileImage(
        { ContentType, Originalname }: { ContentType: string, Originalname: string },
        user: HUser): Promise<string> {
        const { Key, url } = await this.cloudService.createPreSignedUlpoadAssetLink({
            expiresIn: 30,
            Originalname, ContentType, path: `User/${user._id.toString()}/profile`
        })
        user.image = Key as string
        await user.save();

        await this.cloudService.deletFolderByPrefix({ Prefix: `User/${user._id.toString()}/profile` })
        return url;
    }
    // async profileImage(file: IFile, user: HUser): Promise<IUser> {
    //     const oldImage = user.image
    //     const { Key } = await this.cloudService.uploadLargeAsset({ file, path: `User/${user._id.toString()}/profile` })
    //     user.image = Key as string
    //     await user.save();
    //     if (oldImage?.length) {
    //         await this.cloudService.deleteAsset({ Key: oldImage })
    //     }
    //     await this.cloudService.deletFolderByPrefix({ Prefix: `User/${user._id.toString()}/profile` })
    //     return user.toJSON();
    // }
    async profileCoverImages(files: IFile[], user: HUser): Promise<IUser> {
        const oldCover = user.coverImage || []
        user.coverImage = await this.cloudService.uploadAssets({ files, path: `User/${user._id.toString()}/profile/cover` })
        await user.save();
        if (oldCover?.length) {
            await this.cloudService.deleteAssets({ Keys: oldCover })
        }
        return user.toJSON();
    }
    async rotateToken(payload: JwtPayloadType, user: HUser, issuer: string) {
        const accessExpiresIn = (payload.iat + ACCESS_TOKEN_EXPIRES_IN) * 1000
        const currentTime = Date.now() + (30 * 60000)

        if (currentTime < accessExpiresIn) {
            throw new ConflictException("Sorry we can't create new login credentials while the old one is already not expired")
        }
        const data = await this.tokenService.createLoginCredentials({ user, issuer })
        await this.tokenService.createRevokeToken({ payload })
        return data;
    }

    async logout(payload: JwtPayloadType, user: HUser, { action = LogOutEnum.DEVICE }: { action: LogOutEnum }) {

        switch (action) {
            case LogOutEnum.ALL:
                user.changeCredentialsTime = new Date();
                await user.save()
                const prefix = this.tokenService.userBaseRevokeTokenKey({ userId: payload.sub })
                await this.cacheService.del({
                    key: await this.cacheService.keys({ prefix })
                })
                break;
            default:
                await this.tokenService.createRevokeToken({ payload })
                break;
        }
        return;
    }

    async sendFriendRequst({ receiverId, note }: SendFriendRequest, user: HUser): Promise<any> {
        // check if receiver exist of not 
        if (user._id.equals(new mongoose.Types.ObjectId(receiverId))) {
            throw new ConflictException("user can't send request to himself")
        }
        // await this.userRepository.findOne({})
        const receiver = await this.userRepository.findOne({
            filter: {
                _id: receiverId,
                blocked: { $ne: user._id }
            }
        })
        if (!receiver) { throw new ConflictException("In-valid receiver account") }

        // check if the status exist before
        const checkFriendRequseStatus = await this.friendRequestRepository.findOne({
            filter: {
                senderId: { $in: [user._id, receiverId] },
                receiverId: { $in: [user._id, receiverId] },
            }
        })
        // if not change status to be 
        if (checkFriendRequseStatus) { throw new ConflictException("Friend Request already sent before") }
        const request = await this.friendRequestRepository.create({
            data: {
                senderId: user._id,
                receiverId: receiver.id,
                note
            }
        })

        return request.toJSON();
    }

    async acceptFriendRequst({ friendRequestId }: AcceptFriendRequestDto, user: HUser): Promise<any> {
        // check if request exist or not 
        const receiverId = user._id;
        const request = await this.friendRequestRepository.findOneAndUpdate({
            filter: {
                _id: friendRequestId,
                status: FriendRequestEnum.PENDING,
                receiverId,
            },
            update: {
                $set: {
                    status: FriendRequestEnum.ACCEPTED
                }
            }
        })
        if (!request) { throw new NotFoundException("In-valid Friend Request") }
        await Promise.all([
            this.userRepository.updateOne({
                filter: {
                    _id: request.senderId
                },
                update: {
                    $addToSet: { friends: request.receiverId }
                }
            }),
            this.userRepository.updateOne({
                filter: {
                    _id: request.receiverId
                },
                update: {
                    $addToSet: { friends: request.senderId }
                }
            })
        ])
        await this.friendRequestRepository.deleteOne({
            filter: { friendRequestId }
        })
        return request.toJSON();
    }
    async cancelFriendRequst({ friendRequestId }: AcceptFriendRequestDto, user: HUser): Promise<any> {
        const request = await this.friendRequestRepository.findOneAndDelete({
            filter: {
                _id: friendRequestId,
                status: FriendRequestEnum.PENDING,
                $or: [{ senderId: user._id }, { recverId: user._id }]
            }
        })
        if (!request) { throw new NotFoundException("In-valid Friend Request") }
        return request.toJSON();
    }
    async unFriend({ receiverId }: UnFriendDto, user: HUser): Promise<any> {
        const [userUpdated, receiverUpdated] = await Promise.all([
            this.userRepository.findOneAndUpdate({
                filter: {
                    _id: user._id,
                    friends: receiverId
                },
                update: {
                    $pull: {
                        friends: receiverId
                    }
                }
            }),
            this.userRepository.findOneAndUpdate({
                filter: {
                    _id: receiverId,
                    friends: user._id
                },
                update: {
                    $pull: {
                        friends: user._id
                    }
                }
            })
        ])
        if (!userUpdated || !receiverUpdated) { throw new NotFoundException("In-valid Request") }
        return { userUpdated, receiverUpdated };
    }
    async blockFriend({ receiverId }: UnFriendDto, user: HUser): Promise<any> {
        const [userUpdated, receiverUpdated] = await Promise.all([
            this.userRepository.findOneAndUpdate({
                filter: {
                    _id: user._id,
                    friends: receiverId
                },
                update: {
                    $pull: {
                        friends: receiverId
                    },
                    $addToSet: { blocked: receiverId }
                }
            }),
            this.userRepository.findOneAndUpdate({
                filter: {
                    _id: receiverId,
                    friends: user._id
                },
                update: {
                    $pull: {
                        friends: user._id
                    }
                }
            })
        ])
        if (!userUpdated || !receiverUpdated) { throw new NotFoundException("In-valid Request") }
        return { userUpdated, receiverUpdated };
    }

}

export const userService = new UserService();