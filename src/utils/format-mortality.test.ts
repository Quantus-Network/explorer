import { formatMortality } from './format-mortality';

describe('formatMortality', () => {
  it('shows the period and the valid block range of a mortal transaction', () => {
    expect(
      formatMortality({
        mortality: 'MORTAL',
        mortality_period: 64,
        valid_from_block: 565081,
        valid_to_block: 565144
      })
    ).toBe('Mortal · 64 blocks (valid from #565,081 to #565,144)');
  });

  it('shows Immortal without a range', () => {
    expect(
      formatMortality({
        mortality: 'IMMORTAL',
        mortality_period: null,
        valid_from_block: null,
        valid_to_block: null
      })
    ).toBe('Immortal');
  });
});
