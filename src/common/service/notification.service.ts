import { CacheService, cacheService } from './cache.service';
import { App, cert, initializeApp } from "firebase-admin"
import { getMessaging } from "firebase-admin/messaging"
import mongoose from "mongoose";
import { readFileSync } from "node:fs"
import { resolve } from "node:path"
type userIdType = mongoose.Types.ObjectId | string
export class NotificationService {
    private client: App;
    private cacheService: CacheService;

    constructor() {
        this.cacheService = cacheService;
        this.client = initializeApp({
            credential: cert(JSON.parse(readFileSync(resolve('./src/config/socialapp-75940-firebase-adminsdk-fbsvc-2a936fff33.json')) as unknown as string))
        })
    }
    key({ userId }: { userId: userIdType }) {
        return `user:FCM:${userId.toString()}`;
    }
    async addFCM({ userId, FCM }: { userId: userIdType, FCM: string }) {
        return await this.cacheService.sAdd({ key: this.key({ userId }), value: FCM });
    }
    async removeFCM({ userId, FCM }: { userId: userIdType, FCM: string }) {
        return await this.cacheService.sRem({ key: this.key({ userId }), value: FCM });
    }
    async getFCMs({ userId }: { userId: userIdType }) {
        return await this.cacheService.sMembers({ key: this.key({ userId }) });
    }
    async hasFCM({ userId }: { userId: userIdType }) {
        return await this.cacheService.sCard({ key: this.key({ userId }) });
    }
    async removeFCMUser({ userId, FCM }: { userId: userIdType, FCM: string }) {
        return await this.cacheService.del({ key: this.key({ userId }) });
    }
    async sendNotification({
        token,
        notification
    }: {
        token: string,
        notification: { title: string, body: string, imageUrl?: string }
    }) {
        return await getMessaging(this.client).send({
            token,
            notification
        });
    }
    async sendNotifications({
        tokens,
        notification
    }: {
        tokens: string[],
        notification: { title: string, body: string, imageUrl?: string }
    }) {
        return await Promise.allSettled(tokens.map(token => this.sendNotification({ token, notification })))
    }
}

export const notificationService = new NotificationService()