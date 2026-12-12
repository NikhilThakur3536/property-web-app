'use client';

import { Input } from '@/components/ui/input';
import { uploadMedia } from '@/lib/finance/http';
import { paymentInfo, type PaymentInfo } from '@/lib/finance/payment-info';
import { Field, fmtDate } from '@/components/rent-inventory/shared';

/** Offline methods every "record payment" endpoint accepts. */
export const PAYMENT_METHODS = ['BANK_TRANSFER', 'CHEQUE', 'CASH', 'UPI', 'CARD', 'OTHER'] as const;

export interface PaymentDetailsState {
  bankName: string;
  bankAccountRef: string;
  chequeNumber: string;
  chequeDate: string;
  proof: File | null;
}

export const emptyPaymentDetails: PaymentDetailsState = { bankName: '', bankAccountRef: '', chequeNumber: '', chequeDate: '', proof: null };

/** Bank, cheque and proof inputs shown under the method of a payment form. */
export function PaymentDetailFields({
  method,
  value,
  onChange,
  cheque = true,
}: {
  method: string;
  value: PaymentDetailsState;
  onChange: (v: PaymentDetailsState) => void;
  cheque?: boolean;
}) {
  const set = (p: Partial<PaymentDetailsState>) => onChange({ ...value, ...p });
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {method !== 'CASH' && (
        <>
          <Field label="Bank name (optional)">
            <Input value={value.bankName} onChange={(e) => set({ bankName: e.target.value })} />
          </Field>
          <Field label="Account / IBAN (optional)">
            <Input value={value.bankAccountRef} onChange={(e) => set({ bankAccountRef: e.target.value })} />
          </Field>
        </>
      )}
      {cheque && method === 'CHEQUE' && (
        <>
          <Field label="Cheque number">
            <Input value={value.chequeNumber} onChange={(e) => set({ chequeNumber: e.target.value })} />
          </Field>
          <Field label="Cheque date">
            <Input type="date" value={value.chequeDate} onChange={(e) => set({ chequeDate: e.target.value })} />
          </Field>
        </>
      )}
      <Field label="Proof (optional)" hint={value.proof?.name} className="sm:col-span-2">
        <Input type="file" accept=".pdf,image/*" onChange={(e) => set({ proof: e.target.files?.[0] ?? null })} />
      </Field>
    </div>
  );
}

/** Uploads the proof file (if any) and returns only the fields that apply to the method. */
export async function resolvePaymentDetails(method: string, d: PaymentDetailsState) {
  const media = d.proof ? await uploadMedia(d.proof) : null;
  const bank = method !== 'CASH';
  const cheque = method === 'CHEQUE';
  return {
    bankName: (bank && d.bankName.trim()) || undefined,
    bankAccountRef: (bank && d.bankAccountRef.trim()) || undefined,
    chequeNumber: (cheque && d.chequeNumber.trim()) || undefined,
    chequeDate: (cheque && d.chequeDate) || undefined,
    proofMediaId: media?.id,
  };
}

/** Compact read-only view of the bank / cheque / proof details stored on a payment. */
export function PaymentInfoText({ info, className = 'text-xs text-muted-foreground' }: { info: PaymentInfo | Record<string, any>; className?: string }) {
  const p = paymentInfo(info);
  const bank = [p.bankName, p.bankAccountRef].filter(Boolean).join(' · ');
  if (!bank && !p.chequeNumber && !p.proofUrl) return null;
  return (
    <div className={className}>
      {bank && <div>{bank}</div>}
      {p.chequeNumber && (
        <div>
          Cheque {p.chequeNumber}
          {p.chequeDate ? ` · ${fmtDate(p.chequeDate)}` : ''}
        </div>
      )}
      {p.proofUrl && (
        <a href={p.proofUrl} target="_blank" rel="noreferrer" className="text-emerald-700 underline">
          View proof
        </a>
      )}
    </div>
  );
}
