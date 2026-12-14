import { IFile } from './../../common/types/multer.types';
import { NextFunction, Request, Response, Router } from "express";
import { authentication, responseFormatter, uploadMiddleWare, validation } from "../../middleware";
import { StorageApproachEnum, TokenTypeEnum } from "../../common/enum";
import { userService } from "./user.service";
import { getISsuer } from "../../common/utilis";
import { fileValidation, localFileUpload } from "../../common/utilis/multer";
import authenticationService from "../authentication/authentication.service";
import { IFriendRequest, IResponse, IUser } from '../../common/interface';
import * as validators from './user.validation'
import { AcceptFriendRequestDto, UnFriendDto } from './dto/user.dto';


const router = Router({ caseSensitive: true, strict: true });

router.get("/", authentication(), responseFormatter(
    async (req: Request, res: Response, next: NextFunction) => {
        return { data: req.user }
    }
))
router.post("/rotate-token", authentication(TokenTypeEnum.REFRESH),
    responseFormatter(
        async (req: Request, res: Response, next: NextFunction) => {
            const data = await userService.rotateToken(req.payload, req.user, getISsuer(req))
            return data
        }
    ))
router.post("/logout", authentication(),
    responseFormatter(
        async (req: Request, res: Response, next: NextFunction) => {
            const data = await userService.logout(req.payload, req.user, req.body)
            return data
        }
    ))
router.patch("/profile-image",
    authentication(),
    responseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<IResponse<string>> => {
            const url = await userService.profileImage(req.body, req.user)
            return { data: url }
        }
    )
)
// router.patch("/profile-image",
//     authentication(),
//     uploadMiddleWare({
//         multerMiddleWare: localFileUpload({ storageApproach: StorageApproachEnum.MEMORY }).single("attachment"),
//         validation: fileValidation.image,
//         customPath: "User",
//     }),
//     responseFormatter(
//         async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IUser>> => {
//             const account = await userService.profileImage(req.file as IFile, req.user)
//             return { data: account }
//         }
//     )
// )
router.patch("/profile-cover-image",
    authentication(),
    uploadMiddleWare({
        multerMiddleWare: localFileUpload({ storageApproach: StorageApproachEnum.MEMORY }).array("attachments", 3),
        validation: fileValidation.image,
        customPath: "User",
    }),
    responseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IUser>> => {
            const account = await userService.profileCoverImages(req.files as IFile[], req.user)
            return { data: account }
        }
    )
)
router.post("/send-friend-request",
    authentication(),
    validation(validators.sendFriendRequest),
    responseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IFriendRequest>> => {
            const request = await userService.sendFriendRequst(req.body, req.user)
            return { data: request }
        }
    )
)
router.patch("/accept-friend-request/:friendRequestId",
    authentication(),
    validation(validators.acceptFriendRequest),
    responseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IFriendRequest>> => {
            const request = await userService.acceptFriendRequst(req.params as AcceptFriendRequestDto, req.user)
            return { data: request }
        }
    )
)
router.patch("/cancel-friend-request/:friendRequestId",
    authentication(),
    validation(validators.acceptFriendRequest),
    responseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IFriendRequest>> => {
            const request = await userService.cancelFriendRequst(req.params as AcceptFriendRequestDto, req.user)
            return { data: request }
        }
    )
)
router.patch("/remove-friend/:receiverId",
    authentication(),
    validation(validators.unFriend),
    responseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IFriendRequest>> => {
            const request = await userService.unFriend(req.params as UnFriendDto, req.user)
            return { data: request }
        }
    )
)
router.patch("/block-friend/:receiverId",
    authentication(),
    validation(validators.unFriend),
    responseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IFriendRequest>> => {
            const request = await userService.blockFriend(req.params as UnFriendDto, req.user)
            return { data: request }
        }
    )
)

export default router