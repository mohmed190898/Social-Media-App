import { postService } from './post.service';
import { NextFunction, Request, Response, Router } from "express";
import { authentication, responseFormatter, uploadMiddleWare, validation } from "../../middleware";
import * as validators from './post.validation'
import { fileValidation, localFileUpload } from '../../common/utilis/multer';
import { StorageApproachEnum } from '../../common/enum';
import { IFile } from '../../common/types';
import { IPaginate, IPost, IResponse } from '../../common/interface';
import { ListDto, ReactDto, updatePostDto } from './dto/post.dto';
const router = Router();


router.post("/create-new-post",
    authentication(),
    uploadMiddleWare({
        multerMiddleWare: localFileUpload({ storageApproach: StorageApproachEnum.MEMORY }).array("attachments", 3),
        validation: fileValidation.image,
        isRequired: false
    }),
    validation(validators.createPost),
    responseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IPost>> => {
            const post = await postService.createNewPost(req.validate.body, req.user, req.files as IFile[]);
            return { data: post };
        }
    ))
router.get("/get-all-posts", authentication(),
    responseFormatter(
        async (req: Request, res: Response, next: NextFunction) => {
            const data = await postService.getAllPosts(req.user);
            return { data };
        }
    ))
router.get("/get-post-ById/:postId", authentication(),
    responseFormatter(
        async (req: Request, res: Response, next: NextFunction) => {
            const { postId } = req.params;
            if (typeof postId !== "string") {
                throw new Error("Invalid post Id")
            }
            const data = await postService.getPostById(postId, req.user._id);
            return { data };
        }
    ))
router.delete("/delete-post-ById/:postId", authentication(),
    responseFormatter(
        async (req: Request, res: Response, next: NextFunction) => {
            const { postId } = req.params;
            if (typeof postId !== "string") {
                throw new Error("Invalid post Id")
            }
            const data = await postService.deletePostById(postId, req.user._id);
            return { data };
        }
    ))
// router.patch("/update-post-ById/:postId", authentication(),
//     responseFormatter(
//         async (req: Request, res: Response, next: NextFunction) => {
//             const { postId } = req.params;
//             if (typeof postId !== "string") {
//                 throw new Error("Invalid post Id")
//             }
//             const data = await postService.updatePost(req.body, postId, req.user._id);
//             return { data };
//         }
//     ))
router.patch("/:postId", authentication(),
    uploadMiddleWare({
        multerMiddleWare: localFileUpload({ storageApproach: StorageApproachEnum.MEMORY }).array("attachments", 3),
        validation: fileValidation.image,
        isRequired: false
    }),
    validation(validators.updatePost),
    responseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IPost>> => {
            const post = await postService.updatePost(
                req.params as updatePostDto['params'],
                req.validate.body, req.user, req.files as IFile[]);
            return { data: post };
        }
    ))
router.get("/list-posts",
    authentication(),
    validation(validators.list),
    responseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IPaginate<IPost>>> => {
            const data = await postService.list(req.user, req.validate.query as ListDto['query']);
            return { status: 200, data };
        }
    ))
router.patch("/:postId/react",
    authentication(),
    validation(validators.react),
    responseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IPost>> => {
            const data = await postService.react(req.user, req.params as ReactDto['params'], req.validate.body);
            return { data };
        }
    ))


export default router