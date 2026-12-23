import { PrivacyEnum, ReactionEnum } from '../enum/post.enum';
import { IUser } from './user.interface';
import mongoose from "mongoose";

export interface IReaction {
    createdBy: mongoose.Types.ObjectId;
    createdAt?: Date;
    updatedAt?: Date;
    emoji: ReactionEnum;
}

export interface IPost {
    folderId: number;
    content: string;
    attachments?: string[];
    mentions?: mongoose.Types.ObjectId | IUser[];
    allowShare: boolean;
    sharedBy: mongoose.Types.ObjectId | IUser[];
    privacy: PrivacyEnum
    reactions?: IReaction[];
    
    createdBy: mongoose.Types.ObjectId | IUser;
    createdAt?: Date;
    updatedAt?: Date;
}