import { SnapshotType } from '@prisma/client';

export interface ConnectorSyncRequest {
  clubId: string;
  provider: string;
  sourceSystem: string;
  snapshotType: SnapshotType;
  periodStart?: Date;
  periodEnd?: Date;
}

export interface ConnectorProgramRow {
  program_name: string;
  program_type: string;
  day_time: string;
  capacity: number;
  enrolled: number;
  status: string;
  price: number;
  is_prime_time: boolean;
  repeat_rate: number;
  total_bookings: number;
  member_percentage: number;
  prime_percentage: number;
}

export interface ConnectorAdapter {
  provider: string;
  sync(request: ConnectorSyncRequest): Promise<ConnectorProgramRow[]>;
}

class NoopConnectorAdapter implements ConnectorAdapter {
  provider: string;

  constructor(provider: string) {
    this.provider = provider;
  }

  async sync(): Promise<ConnectorProgramRow[]> {
    return [];
  }
}

const adapters = new Map<string, ConnectorAdapter>();

export function registerConnectorAdapter(adapter: ConnectorAdapter): void {
  adapters.set(adapter.provider, adapter);
}

export function getConnectorAdapter(provider: string): ConnectorAdapter {
  return adapters.get(provider) ?? new NoopConnectorAdapter(provider);
}

export const connectorFrameworkInfo = {
  status: 'ready',
  message: 'Connector adapter framework is registered. Add provider adapters to ingest external APIs.',
};
