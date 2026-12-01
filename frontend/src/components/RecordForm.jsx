import { useRef, useState } from 'react';
export const inputClass = 'mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-slate-900 focus:outline-2 focus:outline-brand-600';
export const buttonClass = 'rounded-xl bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-800 disabled:opacity-50';
export const secondaryClass = 'rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50';
export function Field({ label, ...props }) { return <label className="block text-sm font-medium text-slate-700">{label}<input className={inputClass} {...props} /></label>; }
export function Notice({ error, message }) { return error || message ? <p role={error ? 'alert' : 'status'} className={`mb-5 rounded-xl p-4 text-sm ${error ? 'bg-red-50 text-red-800' : 'bg-emerald-50 text-emerald-800'}`}>{error || message}</p> : null; }
export function PhotoInput({ value, onChange, onError, label = 'Photo', hint = 'JPEG or PNG, up to 2 MB. Save to apply your changes.', disabled, profileStyle = false, fallbackInitial = '' }) {
  const inputRef = useRef(null);
  const [fileName, setFileName] = useState('');
  async function choose(event) {
    const file = event.target.files[0]; event.target.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png'].includes(file.type) || file.size > 2 * 1024 * 1024) { onError('Choose a JPEG or PNG photo under 2 MB.'); return; }
    try {
      const data = await new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = reject; reader.readAsDataURL(file); });
      await new Promise((resolve, reject) => { const image = new Image(); image.onload = resolve; image.onerror = reject; image.src = data; });
      onError(''); setFileName(file.name); onChange(data);
    } catch { onError('This photo could not be opened. Choose another file.'); }
  }
  return <div className="space-y-3"><label className="block text-sm font-medium text-slate-700">{label}<input ref={inputRef} disabled={disabled} type="file" accept="image/jpeg,image/png" onChange={choose} className="sr-only" tabIndex={-1} /></label>{profileStyle && <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-brand-100 bg-gradient-to-r from-brand-50 to-white p-4">{value ? <img src={value} alt="Profile photo preview" className="h-24 w-24 rounded-full border-4 border-white object-cover shadow-sm" /> : <span aria-label="No profile photo selected" className="grid h-24 w-24 place-items-center rounded-full border-4 border-white bg-brand-700 text-3xl font-bold text-white shadow-sm">{fallbackInitial || '?'}</span>}<div><p className="font-semibold text-slate-900">Photo preview</p><p className="mt-1 text-xs text-slate-600">{value ? 'Save your profile to apply this photo.' : 'Choose a photo to add to your profile.'}</p></div></div>}<div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3"><button type="button" disabled={disabled} className={profileStyle ? `${buttonClass} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700` : secondaryClass} onClick={() => inputRef.current?.click()}>Choose File</button><span className="min-w-0 break-all text-sm text-slate-500" role="status">{fileName || 'No File Chosen'}</span></div><p className="text-xs text-slate-500">{hint}</p>{value && (profileStyle ? <button disabled={disabled} type="button" className="rounded-xl border border-brand-100 bg-white px-4 py-2.5 text-sm font-semibold text-brand-800 transition hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 disabled:opacity-50" onClick={() => { setFileName(''); onChange(null); }}>Remove photo</button> : <div className="flex items-center gap-4"><img src={value} alt={label + ' preview'} className="h-24 w-24 rounded-xl object-cover" /><button disabled={disabled} type="button" className={secondaryClass} onClick={() => { setFileName(''); onChange(null); }}>Remove photo</button></div>)}</div>;
}
