
import { z } from "zod";
import { createComment, list, react, replyComment, updateComment } from "../comment.validation";


export type createCommentDto = z.infer<ReturnType<typeof createComment>>
export type replyCommentDto = z.infer<ReturnType<typeof replyComment>>
export type updateCommentDto = z.infer<ReturnType<typeof updateComment>>
export type ListDto = z.infer<ReturnType<typeof list>>
export type ReactDto = z.infer<ReturnType<typeof react>>
