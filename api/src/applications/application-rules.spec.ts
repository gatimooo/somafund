import { canOfficerMove, isMoneyFund, resolveAward } from './application-rules';

describe('application rules', () => {
  it('allows the review path and nothing else', () => {
    expect(canOfficerMove('SUBMITTED', 'UNDER_REVIEW')).toBe(true);
    expect(canOfficerMove('UNDER_REVIEW', 'APPROVED')).toBe(true);
    expect(canOfficerMove('APPROVED', 'DISBURSED')).toBe(true);
    expect(canOfficerMove('SUBMITTED', 'APPROVED')).toBe(false); // cannot skip review
    expect(canOfficerMove('SUBMITTED', 'DISBURSED')).toBe(false);
  });

  it('treats finished applications as final', () => {
    for (const to of ['UNDER_REVIEW', 'APPROVED', 'SUBMITTED'] as const) {
      expect(canOfficerMove('REJECTED', to)).toBe(false);
      expect(canOfficerMove('CANCELLED', to)).toBe(false);
      expect(canOfficerMove('DISBURSED', to)).toBe(false);
    }
  });

  it('knows which funds move money', () => {
    expect(isMoneyFund('STIPEND')).toBe(true);
    expect(isMoneyFund('EXAM_FEE')).toBe(true);
    expect(isMoneyFund('DEVICE_LOAN')).toBe(false);
    expect(isMoneyFund('LAB_ACCESS')).toBe(false);
  });

  it('defaults the award to the request, capped at the maximum', () => {
    expect(resolveAward({ type: 'STIPEND', maxAward: 5000 }, 3000)).toEqual({ amount: 3000 });
    expect(resolveAward({ type: 'STIPEND', maxAward: 5000 }, 9000)).toEqual({ amount: 5000 });
  });

  it('rejects an award above the maximum or below one', () => {
    expect(resolveAward({ type: 'STIPEND', maxAward: 5000 }, 3000, 5001)).toHaveProperty('error');
    expect(resolveAward({ type: 'STIPEND', maxAward: 5000 }, 3000, 0)).toHaveProperty('error');
  });

  it('awards no money for loans and lab access', () => {
    expect(resolveAward({ type: 'DEVICE_LOAN', maxAward: 0 }, 0)).toEqual({ amount: 0 });
  });
});
