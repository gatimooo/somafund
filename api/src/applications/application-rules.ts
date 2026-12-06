import { ApplicationStatus, FundType } from '@prisma/client';

// Pure rules, with no database or framework, so they are trivial to unit-test.

// What a fund officer may do next. Applicants cancel through their own route.
const OFFICER_TRANSITIONS: Record<ApplicationStatus, ApplicationStatus[]> = {
  SUBMITTED: ['UNDER_REVIEW', 'REJECTED'],
  UNDER_REVIEW: ['APPROVED', 'REJECTED'],
  APPROVED: ['DISBURSED'],
  REJECTED: [],
  DISBURSED: [],
  CANCELLED: [],
};

export const APPLICANT_CANCELLABLE: ApplicationStatus[] = ['SUBMITTED', 'UNDER_REVIEW'];

export function canOfficerMove(from: ApplicationStatus, to: ApplicationStatus): boolean {
  return OFFICER_TRANSITIONS[from].includes(to);
}

// Stipends and exam fees move money. Device loans and lab access do not.
export function isMoneyFund(type: FundType): boolean {
  return type === 'STIPEND' || type === 'EXAM_FEE';
}

export type AwardResult = { amount: number } | { error: string };

// The amount an officer awards on approval. It defaults to what was requested
// (capped at the fund's maximum) and may never exceed the maximum.
export function resolveAward(
  fund: { type: FundType; maxAward: number },
  amountRequested: number,
  provided?: number,
): AwardResult {
  if (!isMoneyFund(fund.type)) return { amount: 0 };
  const amount = provided ?? Math.min(amountRequested, fund.maxAward);
  if (!Number.isInteger(amount) || amount < 1 || amount > fund.maxAward) {
    return { error: `The award must be between 1 and ${fund.maxAward} KES` };
  }
  return { amount };
}
