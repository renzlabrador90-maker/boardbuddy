import { useEffect } from 'react';
import { Printer, X } from 'lucide-react';
import { pesos } from '../services/records';

const dateTime = value => value ? new Date(value).toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' }) : 'Not recorded';

export default function PaymentReceipt({ payment, onClose }) {
  useEffect(() => {
    function closeOnEscape(event) { if (event.key === 'Escape') onClose(); }
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [onClose]);

  if (payment.status !== 'Paid') return null;
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 print:static print:block print:bg-white print:p-0" role="presentation">
    <div role="dialog" aria-modal="true" aria-labelledby="payment-receipt-title" className="receipt-print-area max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl print:max-h-none print:max-w-none print:overflow-visible print:rounded-none print:p-0 print:shadow-none sm:p-8">
      <div className="print-hide mb-6 flex justify-end gap-2"><button type="button" onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-xl bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700"><Printer size={16} aria-hidden="true" />Print receipt</button><button type="button" onClick={onClose} aria-label="Close receipt" className="rounded-xl border border-slate-200 p-2 text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-brand-700"><X size={18} aria-hidden="true" /></button></div>
      <div className="border-b border-slate-200 pb-5"><p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-700">BoardBuddy</p><h2 id="payment-receipt-title" className="mt-2 text-2xl font-bold text-[#0b2545]">Payment receipt</h2><p className="mt-1 text-sm text-slate-600">Confirmed payment record</p></div>
      <div className="mt-6 flex flex-wrap items-start justify-between gap-4"><div><p className="text-sm text-slate-500">Receipt number</p><p className="font-bold text-slate-900">BB-PAY-{String(payment.id).padStart(6, '0')}</p></div><span className="rounded-full bg-green-100 px-3 py-1 text-sm font-semibold text-green-800">Paid</span></div>
      <dl className="mt-6 grid gap-x-6 gap-y-4 border-y border-slate-200 py-5 text-sm sm:grid-cols-2">
        <Detail label="Boarding house" value={payment.property_name || 'Name not available'} />
        <Detail label="Tenant" value={payment.full_name} />
        <Detail label="Room" value={`Room ${payment.room_number}`} />
        <Detail label="Bill" value={`${payment.title} · ${payment.billing_period}`} />
        <Detail label="Payment method" value={payment.method} />
        <Detail label="Transaction reference" value={payment.reference || 'Not provided'} />
        <Detail label="Payment recorded" value={dateTime(payment.created_at)} />
        <Detail label="Confirmed" value={dateTime(payment.reviewed_at)} />
      </dl>
      <div className="mt-6 flex items-end justify-between gap-4"><p className="text-sm font-medium text-slate-600">Amount paid</p><p className="text-3xl font-bold text-[#0b2545]">{pesos(payment.amount)}</p></div>
      <p className="mt-6 text-xs leading-5 text-slate-500">This receipt shows a payment confirmed by your landlord in BoardBuddy.</p>
    </div>
  </div>;
}

function Detail({ label, value }) {
  return <div className="min-w-0"><dt className="text-slate-500">{label}</dt><dd className="mt-1 break-words font-semibold text-slate-900">{value}</dd></div>;
}
