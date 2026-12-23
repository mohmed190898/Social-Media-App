import mongoose, { Types } from "mongoose";
import { IAttachment } from "./attachment.interface";
import { IPost, IReaction } from "./post.interface";
import { IUser } from "./user.interface";

export interface IComment {
    assetsId: string,
    content: string;
    attachments?: IAttachment[];
    mentions?: mongoose.Types.ObjectId[] | IUser;
    reactions?: IReaction[]


    createdBy: Types.ObjectId;
    postId: mongoose.Types.ObjectId | IPost;
    commentId: mongoose.Types.ObjectId | IComment;
    createdAt?: Date;
    updatedAt?: Date;
}