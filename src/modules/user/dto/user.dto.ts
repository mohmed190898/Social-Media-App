import z from "zod";
import { acceptFriendRequest, sendFriendRequest, unFriend } from "../user.validation";

export type SendFriendRequest = z.infer<ReturnType<typeof sendFriendRequest>>['body']
export type AcceptFriendRequestDto = z.infer<ReturnType<typeof acceptFriendRequest>>['params']
export type UnFriendDto = z.infer<ReturnType<typeof unFriend>>['params']