import mongoose from "mongoose";
import { INotification, } from "../../common/interface";
import { HydratedDocument } from "mongoose";
import { NotificationTypeEnum } from "../../common/enum/notification.enum";

const notificationSchema = new mongoose.Schema<INotification>({
    recipient_id: {
        type: mongoose.Types.ObjectId,
        ref: "User",
        required: true,
        index: true
    },
    sender_id: {
        type: mongoose.Types.ObjectId,
        ref: "User",
        required: true,
    },
    target_id: {
        type: mongoose.Types.ObjectId,
        required: true,
    },
    is_read: {
        type: Boolean,
        default: false
    },
    created_at: Date,
    type: {
        type: String,
        enum: NotificationTypeEnum,
        // default:
    }
}, {
    timestamps: true,
    toObject: { virtuals: true },
    toJSON: { virtuals: true },
    strict: true,
    strictQuery: true,
    autoIndex: true,
})

export const NotificationModel = mongoose.models.Notification || mongoose.model<INotification>("Notification", notificationSchema)
export type HNotification = HydratedDocument<INotification>