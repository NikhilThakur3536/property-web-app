/** Bank, cheque and proof details the backend stores on payments, deposit transactions and payouts. */
export interface PaymentInfo {
  bankName?: string | null;
  bankAccountRef?: string | null;
  chequeNumber?: string | null;
  chequeDate?: string | null;
  proofMediaId?: string | null;
  proofUrl?: string | null;
}

export const paymentInfo = (p: any): PaymentInfo => ({
  bankName: p?.bankName ?? null,
  bankAccountRef: p?.bankAccountRef ?? null,
  chequeNumber: p?.chequeNumber ?? null,
  chequeDate: p?.chequeDate ?? null,
  proofMediaId: p?.proofMediaId ?? null,
  proofUrl: p?.proofUrl ?? p?.proofMedia?.url ?? p?.proof?.url ?? null,
});
