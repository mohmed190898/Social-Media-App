import { z } from "zod"
import { LanguageEnum } from "../../common/enum"
import { generalValidation } from "../../common/utilis"

export const sendFriendRequest = (lang: LanguageEnum) => {
    return z.object({
        body: z.strictObject({
            receiverId: generalValidation.id(lang),
            note: z.string().optional(),
        })
    })
}
export const acceptFriendRequest = (lang: LanguageEnum) => {
    return z.object({
        params: z.strictObject({
            friendRequestId: generalValidation.id(lang),
        })
    })
}

export const unFriend = () => z.object({
    params: z.object({
        receiverId: z.string()
    })
});