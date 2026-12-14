import { generalValidation } from './../../common/utilis/validation';
import { z } from "zod"
import { LanguageEnum, PrivacyEnum } from "../../common/enum"

export const createPost = (lang: LanguageEnum) => {
    return z.object({
        body: z.strictObject({
            mentions: z.array(generalValidation.id(lang).min(1).max(5)).optional(),
            allowShare: z.coerce.boolean().default(true),
            content: z.string().min(5).max(50000).optional(),
            privacy: z.coerce.number().default(PrivacyEnum.PUBLIC),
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

    })
}
