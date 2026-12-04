import { useEffect, useState } from 'react';
import { Check, Copy, KeyRound, ShieldCheck } from 'lucide-react';

export default function SaveRecoveryCode({ code, onContinue }) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previousOverflow; };
  }, []);

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setCopyError(false);
    } catch {
      setCopied(false);
      setCopyError(true);
    }
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-[#071b30]/90 px-4 py-6 sm:py-10">
      <section role="dialog" aria-modal="true" aria-labelledby="recovery-code-title" aria-describedby="recovery-code-description" className="w-full max-w-lg rounded-[28px] border border-white/70 bg-white p-6 shadow-2xl sm:p-9">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-100 text-brand-700"><ShieldCheck size={28} aria-hidden="true" /></div>
        <p className="mt-6 text-xs font-bold uppercase tracking-[0.18em] text-brand-700">Important account step</p>
        <h1 id="recovery-code-title" className="mt-2 text-3xl font-bold leading-tight text-[#0b2545]">Save your recovery code now</h1>
        <p id="recovery-code-description" className="mt-3 text-sm leading-6 text-slate-600">This is the only time BoardBuddy will show this code. Keep it somewhere private. You can use it to set or reset a BoardBuddy password later.</p>

        <div className="mt-6 rounded-2xl border-2 border-brand-700 bg-teal-50 p-5 text-center shadow-[0_0_0_5px_rgba(20,184,166,0.12)]">
          <KeyRound size={24} className="mx-auto text-brand-700" aria-hidden="true" />
          <p className="mt-2 text-xs font-bold uppercase tracking-[0.15em] text-brand-800">Your one-time recovery code</p>
          <code className="mt-3 block select-all break-all rounded-xl bg-white px-3 py-5 text-xl font-extrabold tracking-wider text-[#0b2545] sm:text-2xl" aria-label={`Recovery code ${code}`}>{code}</code>
          <button type="button" autoFocus onClick={copyCode} className="mt-4 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-brand-700 px-5 text-sm font-semibold text-white hover:bg-brand-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700">
            {copied ? <Check size={17} aria-hidden="true" /> : <Copy size={17} aria-hidden="true" />}{copied ? 'Copied' : 'Copy code'}
          </button>
          {copyError && <p role="alert" className="mt-2 text-xs text-red-700">Copy failed. Select the code above and save it manually.</p>}
        </div>

        <p className="mt-5 text-sm leading-6 text-slate-600">The code works once. You can create a replacement later in your profile.</p>
        <label className="mt-5 flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-4 text-sm font-medium text-[#0b2545]"><input type="checkbox" checked={saved} onChange={event => setSaved(event.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-teal-700" />I saved this code somewhere private.</label>
        <button type="button" disabled={!saved} onClick={onContinue} className="mt-4 min-h-12 w-full rounded-xl bg-gradient-to-r from-brand-700 to-brand-600 px-4 font-semibold text-white shadow-md hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 disabled:cursor-not-allowed disabled:opacity-50">Continue to BoardBuddy</button>
      </section>
    </div>
  );
}
