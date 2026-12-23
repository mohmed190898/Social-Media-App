import mongoose from "mongoose";
import { IComment } from "../../common/interface/comment.interface";
import { attachmentSchema } from "./attachment.model";
import { HydratedDocument } from "mongoose";
import { reactionSchema } from "./post.model";
const commentSchema = new mongoose.Schema<IComment>({

    commentId: { type: mongoose.Types.ObjectId, ref: "Comment" },
    postId: { type: mongoose.Types.ObjectId, ref: "Post", required: true },
    assetsId: { type: String },
    createdBy: { type: mongoose.Types.ObjectId, ref: "User", required: true },
    mentions: [{ type: mongoose.Types.ObjectId, ref: "User" }],
    attachments: { type: [attachmentSchema], default: [] },
    content: { type: String, minLength: 2, maxLength: 50000, },
    reactions: [reactionSchema]

}, {
    timestamps: true,
    strict: true,
    strictQuery: true,
    autoIndex: true,
    toObject: { virtuals: true },
    toJSON: { virtuals: true }
})
commentSchema.virtual("replies", {
    localField: "_id",
    foriegnField: "commentId",
    ref: "Comment",
    justOne: true
})
export const CommentModel = mongoose.models.comment || mongoose.model<IComment>("comment", commentSchema)
export type HComment = HydratedDocument<IComment>