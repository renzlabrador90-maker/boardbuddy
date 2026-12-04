import { useRef, useState } from 'react';
import { ImagePlus } from 'lucide-react';
export const inputClass = 'mt-2 w-full min-h-11 rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 shadow-sm outline-none transition-[border-color,box-shadow,background-color] duration-200 placeholder:text-slate-400 hover:border-brand-300 focus:border-brand-700 focus:ring-2 focus:ring-brand-100 disabled:bg-slate-100 disabled:text-slate-500';
export const buttonClass = 'inline-flex min-h-10 items-center justify-center rounded-xl bg-brand-700 px-4 py-2.5 text-[15px] font-semibold text-white shadow-sm transition-[background-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:bg-brand-800 hover:shadow-md active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 disabled:translate-y-0 disabled:opacity-50 disabled:shadow-none';
export const secondaryClass = 'inline-flex min-h-10 items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-[15px] font-semibold text-[#0b2545] shadow-sm transition-[border-color,background-color,box-shadow] hover:border-brand-300 hover:bg-brand-50 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 disabled:opacity-50';
export function Field({ label, ...props }) { return <label className="block text-[15px] font-semibold text-slate-700">{label}<input className={inputClass} {...props} /></label>; }
export function Notice({ error, message }) { return error || message ? <p role={error ? 'alert' : 'status'} className={`mb-5 rounded-xl border p-4 text-sm font-medium ${error ? 'border-red-200 bg-red-50 text-red-800' : 'border-emerald-200 bg-emerald-50 text-emerald-800'}`}>{error || message}</p> : null; }
function resizeProfilePhoto(image) {
  const scale = Math.min(1, 1024 / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Could not prepare photo');
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.82);
}
export function PhotoInput({ value, onChange, onError, label = 'Photo', hint = 'JPEG or PNG, up to 2 MB. Save to apply your changes.', disabled, profileStyle = false, fallbackInitial = '', widePreview = false, primaryButton = false, compact = false }) {
  const inputRef = useRef(null);
  const [fileName, setFileName] = useState('');
  async function choose(event) {
    const file = event.target.files[0]; event.target.value = '';
    if (!file) return;
    const maxSize = profileStyle ? 10 : 2;
    if (!['image/jpeg', 'image/png'].includes(file.type) || file.size > maxSize * 1024 * 1024) { onError(`Choose a JPEG or PNG photo up to ${maxSize} MB.`); return; }
    try {
      const data = await new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = reject; reader.readAsDataURL(file); });
      const image = await new Promise((resolve, reject) => { const loaded = new Image(); loaded.onload = () => resolve(loaded); loaded.onerror = reject; loaded.src = data; });
      const photo = profileStyle ? resizeProfilePhoto(image) : data;
      if (photo.length > 2800000) { onError('This photo could not be reduced enough. Choose another photo.'); return; }
      onError(''); setFileName(file.name); onChange(photo);
    } catch { onError('This photo could not be opened. Choose another file.'); }
  }
  const fileStatus = fileName || 'No File Chosen';
  return <div className="space-y-3">
    <label className={compact ? 'sr-only' : 'block text-sm font-medium text-slate-700'}>{label}<input ref={inputRef} disabled={disabled} type="file" accept="image/jpeg,image/png" onChange={choose} className="sr-only" tabIndex={-1} /></label>
    {profileStyle && <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-brand-100 bg-gradient-to-r from-brand-50 to-white p-4">
      {value ? <img src={value} alt="Profile photo preview" className="h-24 w-24 rounded-full border-4 border-white object-cover shadow-sm" /> : <span aria-label="No profile photo selected" className="grid h-24 w-24 place-items-center rounded-full border-4 border-white bg-brand-700 text-3xl font-bold text-white shadow-sm">{fallbackInitial || '?'}</span>}
      <div><p className="font-semibold text-slate-900">Photo preview</p><p className="mt-1 text-xs text-slate-600">{value ? 'Save your profile to apply this photo.' : 'Choose a photo to add to your profile.'}</p></div>
    </div>}
    {widePreview && !profileStyle && (value ? <img src={value} alt={label + ' preview'} className="h-64 w-full rounded-xl border border-slate-200 bg-white object-contain shadow-sm sm:h-72" /> : <div className="flex h-64 flex-col items-center justify-center rounded-xl border border-dashed border-brand-200 bg-brand-50/50 text-center text-brand-700 sm:h-72"><ImagePlus size={30} aria-hidden="true" /><p className="mt-3 text-sm font-medium">Your photo will appear here</p></div>)}
    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
      <button type="button" disabled={disabled} className={primaryButton ? `${buttonClass} min-h-11 px-6 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700` : profileStyle ? `${buttonClass} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700` : secondaryClass} onClick={() => inputRef.current?.click()}>{compact ? 'Choose photo' : 'Choose File'}</button>
      {compact && value && <button type="button" disabled={disabled} className={`${buttonClass} min-h-11 px-6 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700`} onClick={() => { setFileName(''); onChange(null); }}>Remove photo</button>}
      {compact ? <span className="sr-only" role="status">{fileName || (value ? 'Photo selected' : 'No photo selected')}</span> : <span className="min-w-0 break-all text-sm text-slate-500" role="status">{fileStatus}</span>}
    </div>
    <p className="text-xs text-slate-500">{hint}</p>
    {value && !compact && (profileStyle ? <button disabled={disabled} type="button" className="rounded-xl border border-brand-100 bg-white px-4 py-2.5 text-sm font-semibold text-brand-800 transition hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 disabled:opacity-50" onClick={() => { setFileName(''); onChange(null); }}>Remove photo</button> : <div className={widePreview ? 'flex justify-end' : 'flex items-center gap-4'}>{!widePreview && <img src={value} alt={label + ' preview'} className="h-24 w-24 rounded-xl object-cover" />}<button disabled={disabled} type="button" className={secondaryClass} onClick={() => { setFileName(''); onChange(null); }}>Remove photo</button></div>)}
  </div>;
}
