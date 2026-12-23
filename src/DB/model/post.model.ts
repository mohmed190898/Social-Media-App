import mongoose, { HydratedDocument } from "mongoose";
import { IPost, IReaction } from "../../common/interface";
import { PrivacyEnum, ReactionEnum } from "../../common/enum";

export const reactionSchema = new mongoose.Schema<IReaction>({
    createdBy: {
        type: mongoose.Types.ObjectId,
        required: true,
        ref: "User"
    },
    emoji: { type: Number, enum: ReactionEnum, default: ReactionEnum.LIKE }
}, {
    timestamps: true,
    strict: true,
    strictQuery: true,
    autoIndex: true,
})

const postSchema = new mongoose.Schema<IPost>({
    folderId: { type: Number, required: true },
    sharedBy: [{ type: mongoose.Types.ObjectId, ref: 'User' }],
    mentions: [{ type: mongoose.Types.ObjectId, ref: 'User' }],
    content: {
        type: String,
        required: function (this) { return !this.attachments?.length },
        minLength: 2,
        maxLength: 50000,
    },
    attachments: [String],
    privacy: { type: Number, enum: PrivacyEnum },
    reactions: [reactionSchema],
    createdBy: {
        type: mongoose.Types.ObjectId,
        required: true,
        ref: "User"
    }
}, {
    timestamps: true,
    strict: true,
    strictQuery: true,
    autoIndex: true,
})
postSchema.virtual("comments", {
    localField: "_id",
    foriegnField: "postId",
    ref: "Comment",
    justOne: true
})
export const PostModel = mongoose.models.post || mongoose.model<IPost>("post", postSchema)
export type HPost = HydratedDocument<IPost>
