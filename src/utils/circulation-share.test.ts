import { KNOWN_ADDRESSES } from '@/constants/known-addresses';

import type { CirculationShareInput } from './circulation-share';
import { circulationShare } from './circulation-share';

const transparent = (
  free: string,
  circulating: bigint,
  total: bigint = circulating
): CirculationShareInput => ({
  accountId: 'qzAccount',
  free,
  isMultisig: false,
  isDepositOnly: false,
  hasMinedBlocks: false,
  supply: { total, circulating }
});

describe('circulationShare', () => {
  it('is the balance as a percent of circulating supply', () => {
    expect(circulationShare(transparent('25', BigInt(100)))).toEqual({
      status: 'share',
      percent: '25%'
    });
  });

  it.each([
    ['1', '33.3333%'],
    ['2', '66.6666%']
  ])('cuts %s of 3 to 4 decimals without rounding', (free, percent) => {
    expect(circulationShare(transparent(free, BigInt(3)))).toEqual({
      status: 'share',
      percent
    });
  });

  it('drops trailing zeros', () => {
    expect(circulationShare(transparent('1', BigInt(8)))).toEqual({
      status: 'share',
      percent: '12.5%'
    });
  });

  it('is 0% for a zero balance', () => {
    expect(circulationShare(transparent('0', BigInt(100)))).toEqual({
      status: 'share',
      percent: '0%'
    });
  });

  it('is <0.0001% for a non-zero balance below 0.0001%', () => {
    expect(circulationShare(transparent('1', BigInt(10000000)))).toEqual({
      status: 'share',
      percent: '<0.0001%'
    });
  });

  it('is 100% for a balance equal to circulating supply', () => {
    expect(circulationShare(transparent('100', BigInt(100)))).toEqual({
      status: 'share',
      percent: '100%'
    });
  });

  it.each([
    ['encrypted', true],
    ['potentially encrypted', false]
  ])('is unmeasurable for an %s account', (_, hasMinedBlocks) => {
    expect(
      circulationShare({
        ...transparent('25', BigInt(100)),
        isDepositOnly: true,
        hasMinedBlocks
      })
    ).toEqual({ status: 'unmeasurable' });
  });

  it('gives a share to a deposit-only multisig, which is transparent', () => {
    expect(
      circulationShare({
        ...transparent('25', BigInt(100)),
        isMultisig: true,
        isDepositOnly: true
      })
    ).toEqual({ status: 'share', percent: '25%' });
  });

  it('counts only the Vesting Contract balance above locked vesting', () => {
    expect(
      circulationShare({
        ...transparent('300', BigInt(800), BigInt(1000)),
        accountId: KNOWN_ADDRESSES.vestingContract.address
      })
    ).toEqual({ status: 'share', percent: '12.5%' });
  });

  it('errors when the Vesting Contract holds less than locked vesting', () => {
    const share = circulationShare({
      ...transparent('199', BigInt(800), BigInt(1000)),
      accountId: KNOWN_ADDRESSES.vestingContract.address
    });

    expect(share.status).toBe('error');
  });

  it('errors when a balance exceeds circulating supply', () => {
    expect(circulationShare(transparent('101', BigInt(100))).status).toBe(
      'error'
    );
  });

  it('errors when circulating supply is zero', () => {
    expect(circulationShare(transparent('0', BigInt(0))).status).toBe('error');
  });
});
