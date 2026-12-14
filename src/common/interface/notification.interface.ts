import mongoose from "mongoose";
import { IUser } from "./user.interface";
import { NotificationTypeEnum } from "../enum/notification.enum";


export interface INotification {
    recipient_id: mongoose.Types.ObjectId | IUser,  
    sender_id: mongoose.Types.ObjectId | IUser,  
    target_id: mongoose.Types.ObjectId,  
    is_read: boolean,
    created_at: Date;
    type:NotificationTypeEnum;
}