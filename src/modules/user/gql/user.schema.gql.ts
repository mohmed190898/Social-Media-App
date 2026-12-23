import { GraphQLString } from "graphql"
import * as UserQLTypes from './user.types.gql'
import * as UserArgs from './user.args.gql'
import { userResolver } from "./user.resolver";

export class UserGQLScema {
    constructor() { }
    registerQuery() {
        return {
            sayHi: {
                type: GraphQLString,
                args: {
                    name: { type: GraphQLString }
                },
                resolve: (parent: unknown, args: { name: string }) => {
                    return args.name
                }
            },
            sayHi2: {
                type: GraphQLString,
                args: {
                    name: { type: GraphQLString }
                },
                resolve: (parent: unknown, args: { name: string }) => {
                    return args.name
                }
            }
        }
    }
    registerMutation() {
        return {
            welcome: {
                type: UserQLTypes.sayHiType,
                args: UserArgs.sayHi,
                resolve: userResolver.welcome
            }
        }
    }
}
export const userGQLScema = new UserGQLScema();