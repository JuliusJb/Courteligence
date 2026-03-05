import { applyMapping } from '@/ingest/mapping';

describe('normalization mapping', () => {
  it('maps arbitrary source columns to canonical booking fields', () => {
    const row = {
      'Email Address': 'player@example.com',
      'Program Type': 'league',
      'Start Time': '2024-03-10 18:00',
      Charge: '120',
    };

    const mapping = {
      player_email: 'Email Address',
      booking_type: 'Program Type',
      start_at: 'Start Time',
      price: 'Charge',
    };

    const mapped = applyMapping(row, mapping, ['player_email', 'booking_type', 'start_at', 'price']);

    expect(mapped.player_email).toBe('player@example.com');
    expect(mapped.booking_type).toBe('league');
    expect(mapped.start_at).toBe('2024-03-10 18:00');
    expect(mapped.price).toBe('120');
  });
});
