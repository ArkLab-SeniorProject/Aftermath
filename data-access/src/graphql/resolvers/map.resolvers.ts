// Resolvers used by the resource-locator map (ui/src/pages/map.tsx):
//      findNearbyResources: hospitals, clinics, pharmacies, shelters and assembly points near a point

// the search point comes from geocodeZip / geocodeAddress (recovery-quiz.resolvers.ts),
// so the map reuses the Census Geocoder queries instead of adding new ones

import { type ResourceCategory, findResources } from '../../overpass.js';

interface FindNearbyResourcesArgs {
  latitude: number;
  longitude: number;
  radiusMeters?: number | null;
  categories?: ResourceCategory[] | null;
  limit?: number | null;
}

export const mapQueryResolvers = {
  findNearbyResources: async (_: unknown, args: FindNearbyResourcesArgs) => {
    try {
      return await findResources({
        latitude: args.latitude,
        longitude: args.longitude,
        radiusMeters: args.radiusMeters ?? undefined,
        categories: args.categories ?? undefined,
        limit: args.limit ?? undefined,
      });
    } catch (err) {
      // do not log the coordinates, as they can point at someone's home
      console.error(
        '[findNearbyResources] lookup failed:',
        err instanceof Error ? err.message : err
      );
      throw new Error('Nearby resources are unavailable right now. Please try again.');
    }
  },
};
