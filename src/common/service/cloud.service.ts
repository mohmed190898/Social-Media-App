import { AWS_S3_EXPIRES_IN } from './../../config';
import { CompleteMultipartUploadCommandOutput, DeleteObjectCommand, DeleteObjectCommandOutput, DeleteObjectsCommand, DeleteObjectsCommandOutput, GetObjectCommand, GetObjectCommandOutput, ListObjectsV2Command, ListObjectsV2CommandOutput, ObjectCannedACL, PutObjectCommand, S3Client } from "@aws-sdk/client-s3"
import { APPLICATION_NAME, AWS_S3_ACCESS_KEY_ID, AWS_S3_SECRET_KEY, BUCKET, REGION } from "../../config"
import { randomUUID } from "node:crypto"
import { BadException } from "../exception"
import { IFile } from "../types"
import { Progress, Upload } from "@aws-sdk/lib-storage"
import { getSignedUrl } from "@aws-sdk/s3-request-presigner"

export class CloudService {
    private readonly client: S3Client
    constructor() {
        this.client = new S3Client({
            region: REGION,
            credentials: {
                accessKeyId: AWS_S3_ACCESS_KEY_ID,
                secretAccessKey: AWS_S3_SECRET_KEY
            }
        })
    }
    private generateKey({ path = "public", file }: { path?: string, file: IFile }) {
        return `${APPLICATION_NAME}/${path}/${randomUUID()}_${file.originalname}`
    }

    async createPreSignedUlpoadAssetLink({
        Bucket = BUCKET,
        path = "public",
        ContentType,
        Originalname,
        expiresIn = AWS_S3_EXPIRES_IN
    }: {
        Bucket?: string,
        path?: string,
        ContentType: string,
        Originalname: string,
        expiresIn?: number
    }): Promise<{ url: string, Key: string }> {
        const command = new PutObjectCommand({
            Bucket,
            Key: this.generateKey({ path, file: { originalname: Originalname } as IFile }),
            ContentType
        })
        if (!command.input.Key) {
            throw new BadException("Failed To Upload this asset")
        }
        const url = await getSignedUrl(this.client, command, { expiresIn })
        return { url, Key: command.input.Key }
    }
    async uploadAsset({
        Bucket = BUCKET,
        ACL = ObjectCannedACL.private,
        file,
        path = "public"
    }: {
        Bucket?: string,
        ACL?: ObjectCannedACL,
        file: IFile,
        path?: string
    }): Promise<string> {
        const command = new PutObjectCommand({
            Bucket,
            Key: this.generateKey({ path, file }),
            ACL,
            Body: file.buffer,
            ContentType: file.mimetype
        })
        if (!command.input.Key) {
            throw new BadException("Failed To Upload this asset")
        }
        await this.client.send(command);

        return command.input.Key
    }
    async uploadAssets({
        Bucket = BUCKET,
        ACL = ObjectCannedACL.private,
        files,
        path = "public"
    }: {
        Bucket?: string,
        ACL?: ObjectCannedACL,
        files: IFile[],
        path?: string
    }): Promise<string[]> {
        let urls: string[] = await Promise.all(files.map((file) => this.uploadAsset({ file, ACL, Bucket, path })))
        return urls
    }
    async uploadLargeAssets({
        Bucket = BUCKET,
        ACL = ObjectCannedACL.private,
        files,
        path = "public",
        partSize = 5
    }: {
        Bucket?: string,
        ACL?: ObjectCannedACL,
        files: IFile[],
        path?: string,
        partSize?: number
    }): Promise<string[]> {
        const urls = await Promise.all(files.map((file) => this.uploadLargeAsset({ file, ACL, Bucket, path, partSize })))
        return urls.map(ele => ele.Key) as string[]
    }

    async uploadLargeAsset({
        Bucket = BUCKET,
        ACL = ObjectCannedACL.private,
        file,
        path = "public",
        partSize = 5
    }: {
        Bucket?: string,
        ACL?: ObjectCannedACL,
        file: IFile,
        path?: string,
        partSize?: number
    }): Promise<CompleteMultipartUploadCommandOutput> {

        const upload = new Upload({
            // created client of S3 
            client: this.client,
            // Params [Bucket name ,KEY , ACL , body(file buffer) , contentType ]
            params: {
                Bucket,
                Key: this.generateKey({ path, file }),
                ACL,
                Body: file.buffer,
                ContentType: file.mimetype
            },
            // queue size عدد الأجزاء اللي بترفع بالتوازي
            // queueSize: 5,
            // part size حجم كل جزء من الملف
            partSize: partSize * 1024 * 1024,
            // leavePartsOnError [true , false]
            // leavePartsOnError: false
        })
        upload.on("httpUploadProgress", (process: Progress) => {
            console.log(`${process.loaded}`);
            console.log(`${process.part}`);
            console.log(`${process.total}`);
        })
        return await upload.done()
    }


    async createPreSignedFetchAssetLink({
        Bucket = BUCKET,
        Key,
        expiresIn = AWS_S3_EXPIRES_IN,
        download = 'false',
        filename
    }: {
        Bucket?: string,
        Key: string,
        expiresIn?: number,
        download?: 'false' | 'true',
        filename?: string | undefined
    }): Promise<string> {
        const command = new GetObjectCommand({
            Bucket,
            Key,
            ResponseContentDisposition: download == "true" ? `attachment; filename="${download || filename}"` : undefined
        })
        return await getSignedUrl(this.client, command, { expiresIn })
    }

    async getAsset({
        Bucket = BUCKET,
        Key
    }: {
        Bucket?: string,
        Key: string
    }): Promise<GetObjectCommandOutput> {
        const command = new GetObjectCommand({
            Bucket,
            Key
        })
        return await this.client.send(command);
    }
    async deleteAsset({
        Bucket = BUCKET,
        Key
    }: {
        Bucket?: string,
        Key: string
    }): Promise<DeleteObjectCommandOutput> {
        const command = new DeleteObjectCommand({
            Bucket,
            Key
        })
        return await this.client.send(command);
    }
    async deleteAssets({
        Bucket = BUCKET,
        Keys
    }: {
        Bucket?: string,
        Keys: string[]
    }): Promise<DeleteObjectCommandOutput> {
        const command = new DeleteObjectsCommand({
            Bucket,
            Delete: {
                Objects: Keys.map(key => { return { Key: key } })
            }
        })
        return await this.client.send(command);
    }
    async listFolderDirs({
        Bucket = BUCKET,
        Prefix
    }: {
        Bucket?: string,
        Prefix: string
    }): Promise<ListObjectsV2CommandOutput> {
        const command = new ListObjectsV2Command({
            Bucket,
            Prefix: `${APPLICATION_NAME}/${Prefix}`
        })
        return await this.client.send(command);
    }
    async deletFolderByPrefix({
        Bucket = BUCKET,
        Prefix
    }: {
        Bucket?: string,
        Prefix: string
    }): Promise<DeleteObjectsCommandOutput> {
        const { Contents } = await this.listFolderDirs({ Bucket, Prefix })
        const Keys = Contents?.map((ele) => ele.Key as string) || []
        return await this.deleteAssets({ Bucket, Keys })
    }

}
export const cloudServiceInstance = new CloudService()