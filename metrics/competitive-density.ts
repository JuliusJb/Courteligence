import { CompetitiveProgramDensityIndex } from '@prisma/client';
import { CompetitiveDensityStubOutput } from './types';

export function buildCompetitiveDensityStub(
  densityRecords: CompetitiveProgramDensityIndex[]
): CompetitiveDensityStubOutput {
  return {
    generatedAt: new Date().toISOString(),
    indexedProgramCount: densityRecords.length,
    note: 'Competitive density index stub is in place. Provider integrations are not enabled yet.',
  };
}
