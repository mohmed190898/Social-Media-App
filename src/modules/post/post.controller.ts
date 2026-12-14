import { postService } from './post.service';
import { NextFunction, Request, Response, Router } from "express";
import { authentication, responseFormatter, uploadMiddleWare, validation } from "../../middleware";
import * as validators from './post.validation'
import { fileValidation, localFileUpload } from '../../common/utilis/multer';
import { StorageApproachEnum } from '../../common/enum';
import { IFile } from '../../common/types';
import { IPost, IResponse } from '../../common/interface';
const router = Router();


router.post("/create-new-post",
    authentication(),
    uploadMiddleWare({
        multerMiddleWare: localFileUpload({ storageApproach: StorageApproachEnum.MEMORY }).array("attachments", 3),
        validation: fileValidation.image,
        isRequired:false
    }),
    validation(validators.createPost),
    responseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IPost>> => {
            const post = await postService.createNewPost(req.validate.body, req.user, req.files as IFile[]);
            return { data : post };
        }
    ))
router.get("/get-all-posts", authentication(),
    responseFormatter(
        async (req: Request, res: Response, next: NextFunction) => {
            const data = await postService.getAllPosts(req.user._id);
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
router.patch("/update-post-ById/:postId", authentication(),
    responseFormatter(
        async (req: Request, res: Response, next: NextFunction) => {
            const { postId } = req.params;
            if (typeof postId !== "string") {
                throw new Error("Invalid post Id")
            }
            const data = await postService.updatePost(req.body, postId, req.user._id);
            return { data };
        }
    ))

// Implement the following endpoints:
// •	Create Post: Authenticated users can create a new post.
// •	Get All Posts: Retrieve all posts created by the logged-in user.
// •	Get Single Post: a specific post by Retrieve its ID.
// •	Update Post: Only the post owner can update their post.
// •	Delete Post: Only the post owner can delete their post.


export default router