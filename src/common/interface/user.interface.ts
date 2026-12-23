import mongoose from "mongoose";
import { GenderEnum, ProviderEnum, RoleEnum, UserAccountStatusEnum } from "../enum";


export interface IUser {

    firstName: string,
    lastName: string,
    username?: string,
    email: string,
    password: string,
    gender: GenderEnum,
    role: RoleEnum,
    provider: ProviderEnum,
    status: UserAccountStatusEnum;
    changeStatusAt?: Date;

    phone?: string,
    DOB?: string,
    confirmationMail?: string,
    image?: string,
    coverImage?: string[],
    friends?: mongoose.Types.ObjectId[] ,
    // friends?: mongoose.Types.ObjectId[] | IUser[],
    blocked?: mongoose.Types.ObjectId[] | IUser,
    changeCredentialsTime: Date,
    createdAt?: Date,
    updatedAt?: Date,
}