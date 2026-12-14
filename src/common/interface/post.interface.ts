import { PrivacyEnum, ReactionEnum } from '../enum/post.enum';
import { IUser } from './user.interface';
import mongoose from "mongoose";

export interface IReaction {
    createdBy: mongoose.Types.ObjectId;
    createdAt?: Date;
    updatedAt?: Date;
    reaction: ReactionEnum;
}

export interface IPost {
    folderId:number;
    content: string;
    attachments?: string[];
    mentions?: mongoose.Types.ObjectId | IUser[];
    sharedBy: mongoose.Types.ObjectId | IUser[];
    allowShare: boolean;
    reaction: IReaction[];
    privacy: PrivacyEnum
    createdBy: mongoose.Types.ObjectId;
    createdAt?: Date;
    updatedAt?: Date;
}