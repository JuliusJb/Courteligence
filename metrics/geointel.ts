import { GeoIntelNearbyClub } from '@prisma/client';
import { GeoIntelStubOutput } from './types';

export function buildGeoIntelStub(nearbyClubs: GeoIntelNearbyClub[]): GeoIntelStubOutput {
  return {
    generatedAt: new Date().toISOString(),
    nearbyClubCount: nearbyClubs.length,
    note: 'GeoIntel stub is active. External enrichment APIs are intentionally not wired yet.',
  };
}
