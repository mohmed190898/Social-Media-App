import { generalValidation } from './../../common/utilis/validation';
import { z } from "zod"
import { LanguageEnum, PrivacyEnum, ReactionEnum } from "../../common/enum"

export const createPost = (lang: LanguageEnum) => {
    return z.object({
        body: z.strictObject({
            mentions: z.array(generalValidation.id(lang).min(1).max(5)).optional(),
            allowShare: z.stringbool({ truthy: ['true', 'TRUE'], falsy: ['false', 'FALSE'] }).default(true),
            content: z.string().min(5).max(50000).optional(),
            privacy: z.coerce.number().pipe(z.union([
                z.literal(PrivacyEnum.FRIENDS),
                z.literal(PrivacyEnum.PUBLIC),
                z.literal(PrivacyEnum.ONLY_ME)])).default(PrivacyEnum.PUBLIC),
        }),
        files: z.array(generalValidation.file(lang).optional()).optional()
    }).superRefine((data, ctx) => {
        if (!data.body?.content?.length && !data.files?.length) {
            ctx.addIssue({
                code: "custom",
                path: ['content'],
                message: "content is required"
            })
        }

        if (data.body.mentions?.length) {
            data.body.mentions = [... new Set(data.body.mentions)]
        }
        // if (!Object.values(PrivacyEnum).includes(data.body.privacy)) {
        //     ctx.addIssue({
        //         code: "custom",
        //         path: ['privacy'],
        //         message: "Invalid Privacy"
        //     })
        // }

    })
}

export const list = (lang: LanguageEnum) => {
    return z.object({
        query: z.strictObject({
            page: z.coerce.number().min(1).optional(),
            limit: z.coerce.number().min(1).optional(),
            search: z.string().optional(),
        }),
    })
}
export const react = (lang: LanguageEnum) => {
    return z.object({
        params: z.strictObject({
            postId: generalValidation.id(lang)
        }),
        body: z.strictObject({
            emoji: z.enum(ReactionEnum).default(ReactionEnum.LIKE)
        })
    })
}

export const updatePost = (lang: LanguageEnum) => {
    return z.object({
        params: z.strictObject({
            postId: generalValidation.id(lang)
        }),
        body: z.strictObject({
            removeMentions: z.array(generalValidation.id(lang).min(1)).optional(),
            removeAttachments: z.array(z.string()).min(1).optional(),
            mentions: z.array(generalValidation.id(lang).min(1).max(5)).optional(),
            allowShare: z.stringbool({ truthy: ['true', 'TRUE'], falsy: ['false', 'FALSE'] }).default(true),
            content: z.string().min(5).max(50000).optional(),
            privacy: z.coerce.number().pipe(z.union([
                z.literal(PrivacyEnum.FRIENDS),
                z.literal(PrivacyEnum.PUBLIC),
                z.literal(PrivacyEnum.ONLY_ME)])).optional(),
        }),
        files: z.array(generalValidation.file(lang).optional()).optional()
    }).superRefine((data, ctx) => {
        if (data.body.mentions?.length) {
            data.body.mentions = [... new Set(data.body.mentions)]
        }
        if (data.body.removeMentions?.length) {
            data.body.removeMentions = [... new Set(data.body.removeMentions)]
        }
        if (data.body.removeAttachments?.length) {
            data.body.removeAttachments = [... new Set(data.body.removeAttachments)]
        }


    })
}
