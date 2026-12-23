import { NextFunction, Request, Response, Router } from "express";
import { authentication, responseFormatter, uploadMiddleWare, validation } from "../../middleware";
import * as validators from './comment.validation'
import { fileValidation, localFileUpload } from '../../common/utilis/multer';
import { StorageApproachEnum } from '../../common/enum';
import { IFile } from '../../common/types';
import { IPaginate, IComment, IResponse } from '../../common/interface';
import { ListDto, ReactDto, updateCommentDto } from "./dto/comment.dto";
import { commentService } from './comment.service';
const router = Router();


router.post("/create-new-comment",
    authentication(),
    uploadMiddleWare({
        multerMiddleWare: localFileUpload({ storageApproach: StorageApproachEnum.MEMORY }).array("attachments", 3),
        validation: fileValidation.image,
        isRequired: false
    }),
    validation(validators.createComment),
    responseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IComment>> => {
            const comment = await commentService.createComment(req.validate.body, req.user, req.files as IFile[]);
            return { data: comment };
        }
    ))
router.post("/reply",
    authentication(),
    uploadMiddleWare({
        multerMiddleWare: localFileUpload({ storageApproach: StorageApproachEnum.MEMORY }).array("attachments", 3),
        validation: fileValidation.image,
        isRequired: false
    }),
    validation(validators.replyComment),
    responseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IComment>> => {
            const comment = await commentService.reply(req.validate.body, req.user, req.files as IFile[]);
            return { data: comment };
        }
    ))
router.get("/get-all-comments", authentication(),
    responseFormatter(
        async (req: Request, res: Response, next: NextFunction) => {
            const data = await commentService.getAllPosts(req.user);
            return { data };
        }
    ))
// router.get("/get-comment-ById/:postId", authentication(),
//     responseFormatter(
//         async (req: Request, res: Response, next: NextFunction) => {
//             const { postId } = req.params;
//             if (typeof postId !== "string") {
//                 throw new Error("Invalid comment Id")
//             }
//             const data = await commentService.getPostById(postId, req.user._id);
//             return { data };
//         }
//     ))
// router.delete("/delete-comment-ById/:postId", authentication(),
//     responseFormatter(
//         async (req: Request, res: Response, next: NextFunction) => {
//             const { postId } = req.params;
//             if (typeof postId !== "string") {
//                 throw new Error("Invalid comment Id")
//             }
//             const data = await commentService.deletePostById(postId, req.user._id);
//             return { data };
//         }
//     ))
// router.patch("/update-comment-ById/:postId", authentication(),
//     responseFormatter(
//         async (req: Request, res: Response, next: NextFunction) => {
//             const { postId } = req.params;
//             if (typeof postId !== "string") {
//                 throw new Error("Invalid comment Id")
//             }
//             const data = await commentService.updatePost(req.body, postId, req.user._id);
//             return { data };
//         }
//     ))

// router.get("/list-comments",
//     authentication(),
//     validation(validators.list),
//     responseFormatter(
//         async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IPaginate<IComment>>> => {
//             const data = await commentService.list(req.user, req.validate.query as ListDto['query']);
//             return { status: 200, data };
//         }
//     ))
// router.patch("/:commentId/react",
//     authentication(),
//     validation(validators.react),
//     responseFormatter(
//         async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IComment>> => {
//             const data = await commentService.react(req.user, req.params as ReactDto['params'], req.validate.body);
//             return { data };
//         }
//     ))


export default router






















// import { commentService } from './comment.service';
// import { NextFunction, Request, Response, Router } from "express";
// import { authentication, responseFormatter } from "../../middleware";

// const router = Router();


// router.comment("/create-new-comment/:postId", authentication(), responseFormatter(
//     async (req: Request, res: Response, next: NextFunction) => {
//         const { postId } = req.params;
//         if (typeof postId !== "string") {
//             throw new Error("Invalid comment Id")
//         }
//         const data = await commentService.createComment(postId, req.body, req.user._id);
//         return { data };
//     }
// ))
// router.get("/get-all-comments", authentication(),
//     responseFormatter(
//         async (req: Request, res: Response, next: NextFunction) => {
//             const data = await commentService.getAllComments(req.user._id);
//             return { data };
//         }
//     ))
// router.get("/get-comment-ById/:commentId", authentication(),
//     responseFormatter(
//         async (req: Request, res: Response, next: NextFunction) => {
//             const { commentId } = req.params;
//             if (typeof commentId !== "string") {
//                 throw new Error("Invalid comment Id")
//             }
//             const data = await commentService.getCommentById(commentId, req.user._id);
//             return { data };
//         }
//     ))
// router.delete("/delete-comment-ById/:commentId", authentication(),
//     responseFormatter(
//         async (req: Request, res: Response, next: NextFunction) => {
//             const { commentId } = req.params;
//             if (typeof commentId !== "string") {
//                 throw new Error("Invalid comment Id")
//             }
//             const data = await commentService.deleteCommentById(commentId, req.user._id);
//             return { data };
//         }
//     ))
// router.patch("/update-comment-ById/:commentId", authentication(),
//     responseFormatter(
//         async (req: Request, res: Response, next: NextFunction) => {
//             const { commentId } = req.params;
//             if (typeof commentId !== "string") {
//                 throw new Error("Invalid comment Id")
//             }
//             const data = await commentService.updateComment(req.body, commentId, req.user._id);
//             return { data };
//         }
//     ))


// export default router