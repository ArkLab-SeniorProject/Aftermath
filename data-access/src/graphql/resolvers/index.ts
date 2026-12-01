import { DateTimeScalar, JsonScalar } from '../scalars.js';
// resource-locator map resolvers (OpenStreetMap / Overpass)
import { mapQueryResolvers } from './map.resolvers.js';
import { mutationResolvers } from './mutation.resolvers.js';
import { queryResolvers, typeResolvers } from './query.resolvers.js';
// recovery quiz resolvers (Census Geocoder, OpenFEMA, guest saves)
import {
  recoveryQuizMutationResolvers,
  recoveryQuizQueryResolvers,
} from './recovery-quiz.resolvers.js';

export const resolvers = {
  DateTime: DateTimeScalar,
  JSON: JsonScalar,

  Query: {
    ...queryResolvers,
    ...recoveryQuizQueryResolvers,
    ...mapQueryResolvers,
  },

  Mutation: {
    ...mutationResolvers,
    ...recoveryQuizMutationResolvers,
  },

  ...typeResolvers,
};
