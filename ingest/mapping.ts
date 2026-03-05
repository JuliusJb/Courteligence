import {
  CANONICAL_BOOKING_COLUMNS,
  CANONICAL_PLAYER_COLUMNS,
  DEFAULT_BOOKING_MAPPING,
  DEFAULT_PLAYER_MAPPING,
} from './constants';
import { ColumnMapping, ImportEntity } from './types';

function normalizeLabel(value: string): string {
  return value.trim().toLowerCase().replace(/[\s-]+/g, '_');
}

export function suggestColumnMapping(headers: string[], type: ImportEntity): ColumnMapping {
  const normalizedHeaderMap = new Map<string, string>();
  for (const header of headers) {
    normalizedHeaderMap.set(normalizeLabel(header), header);
  }

  const mapping: ColumnMapping = {};

  const addSuggested = (canonical: string) => {
    const fallback = normalizedHeaderMap.get(normalizeLabel(canonical));
    if (fallback) {
      mapping[canonical] = fallback;
    }
  };

  if (type === 'players' || type === 'mixed') {
    for (const canonical of CANONICAL_PLAYER_COLUMNS) {
      mapping[canonical] = DEFAULT_PLAYER_MAPPING[canonical];
      addSuggested(canonical);
    }
  }

  if (type === 'bookings' || type === 'mixed') {
    for (const canonical of CANONICAL_BOOKING_COLUMNS) {
      mapping[canonical] = DEFAULT_BOOKING_MAPPING[canonical];
      addSuggested(canonical);
    }
  }

  return mapping;
}

export function applyMapping(
  row: Record<string, string>,
  mapping: ColumnMapping,
  canonicalColumns: string[]
): Record<string, string | undefined> {
  const mappedRow: Record<string, string | undefined> = {};

  canonicalColumns.forEach((canonicalColumn) => {
    const sourceColumn = mapping[canonicalColumn];
    mappedRow[canonicalColumn] = sourceColumn ? row[sourceColumn] : undefined;
  });

  return mappedRow;
}

export function mergeMappings(baseMapping: ColumnMapping, persistedMapping?: ColumnMapping): ColumnMapping {
  return {
    ...baseMapping,
    ...(persistedMapping ?? {}),
  };
}
