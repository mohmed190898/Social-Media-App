import mongoose from "mongoose";
import { IFriendRequest } from "../../common/interface";
import { HydratedDocument } from "mongoose";
import { FriendRequestEnum } from "../../common/enum";

const friendRequestSchema = new mongoose.Schema<IFriendRequest>({
    note: { type: String, minLength: 5, maxLength: 5000 },
    senderId: { type: mongoose.Types.ObjectId, ref: "User", required: true },
    receiverId: { type: mongoose.Types.ObjectId, ref: "User", required: true },
    status:{type:Number , default : FriendRequestEnum.PENDING}
}, {
    timestamps: true,
    toObject: { virtuals: true },
    toJSON: { virtuals: true },
    strict: true,
    strictQuery: true,
    autoIndex: true,
})



export const FriendRequestModel = mongoose.models.FriendRequest || mongoose.model<IFriendRequest>("FriendRequest", friendRequestSchema)
export type HFriendRequest = HydratedDocument<IFriendRequest>