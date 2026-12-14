import { FriendRequestModel} from "../../DB/model";
import { IFriendRequest } from "../interface";
import { DatabaseRepository } from "./base.repository";

export class FriendRequestRepository extends DatabaseRepository<IFriendRequest> {
    constructor() {
        super(FriendRequestModel)
    }
}