import { GraphQLObjectType, GraphQLSchema } from "graphql";
import { userGQLScema } from "../user";

const query = new GraphQLObjectType({
    name: "Root_Scehma_Query",
    description: "describe the main object of this quey",
    fields: {
        ...userGQLScema.registerQuery
    }
});
const mutation = new GraphQLObjectType({
    name: "Root_Scehma_Mutation",
    description: "describe the main object of this mutation",
    fields: {
        ...userGQLScema.registerMutation
    }
});

export const schema = new GraphQLSchema({ query, mutation });