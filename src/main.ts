import express from 'express';
import { globalErrorHandeling } from './middleware/error.middleware';
import { ORIGINS, PORT, BUCKET } from './config';
import { bootstrap } from './DB/connection.db';
import { sendEmail } from './common/utilis/email';
import { EmailSubjectEnum } from './common/enum';
import cors from "cors";
import { userController } from './modules/user';
import { postController } from './modules/post';
import { commentController } from './modules/comment';
import { authenticationController } from './modules/authentication';
import { cloudServiceInstance, notificationService } from './common/service';
import { promisify } from 'node:util';
import { pipeline } from 'node:stream';
import { createHandler } from 'graphql-http';
import { schema } from './modules/graphql';
const s3ResponsePipe = promisify(pipeline);

var corsOptions = {
    origin: function (origin: string, callback: Function) {
        if (!ORIGINS.includes(origin)) {
            callback(new Error("Unathourized origin", { cause: { status: 401 } }), origin)
        } else {
            callback(null, ORIGINS)
        }
    }
}
const app = express();
app.use(cors(), express.json());
app.use("/assets", express.static("./assets"))

bootstrap(app, PORT);
app.all("graphql",createHandler({schema:schema}))
app.get("/uploads/preSigned/*path", async (
    req: express.Request,
    res: express.Response,
    next: express.NextFunction) => {
    const Key = (req.params.path as string[]).join("/")
    const { download = "false", filename = (req.params.path as string[]).pop() } = req.query as { download?: 'true' | 'false', filename?: string }
    const url = await cloudServiceInstance.createPreSignedFetchAssetLink({ Key })
    return res.status(200).json({ messge: "Done" })
})
app.get("/uploads/*path", async (
    req: express.Request,
    res: express.Response,
    next: express.NextFunction) => {
    const Key = (req.params.path as string[]).join("/")
    const { download = "false", filename = (req.params.path as string[]).pop() } = req.query as { download?: 'true' | 'false', filename?: string }
    const { Body } = await cloudServiceInstance.getAsset({ Key })
    res.set("Cross-Origin_Resource-Policy", "cross-origin")
    if (download == 'true') {
        res.setHeader("Content-Disposition", `attachment; filename="${filename}"`)
    }
    return await s3ResponsePipe(Body as NodeJS.ReadableStream, res)
})
app.all('/', async (
    req: express.Request,
    res: express.Response,
    next: express.NextFunction): Promise<express.Response> => {
    return res.status(200).json({ message: "done" })
})
app.post('/send-notification', async (
    req: express.Request,
    res: express.Response,
    next: express.NextFunction): Promise<express.Response> => {
    const token = req.body.token as string
    await notificationService.sendNotification({
        token,
        notification:{
            title:"TEST",
            body:"lorem TEST notify"
        }
    })
    return res.status(200).json({ message: "done" })
})
app.use("/auth", authenticationController)
app.use("/user", userController)
app.use("/post", postController)
app.use("/comment", commentController)


app.use(globalErrorHandeling)