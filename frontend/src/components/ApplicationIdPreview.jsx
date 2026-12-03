import { FileText, Trash2 } from 'lucide-react';
import { secondaryClass } from './RecordForm';

export default function ApplicationIdPreview({ value, currentValue, fileName, onRemove, disabled = false }) {
  const preview = value || currentValue;
  if (!preview) return null;
  const isImage = /^data:image\/(jpeg|png);base64,/.test(preview);
  return <div className="mt-4 overflow-hidden rounded-2xl border border-brand-200 bg-white shadow-sm">
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-brand-100 bg-brand-50 px-4 py-3">
      <div><p className="text-sm font-bold text-[#0b2545]">{value ? 'Selected ID preview' : 'Current ID'}</p><p className="max-w-full break-all text-xs text-slate-600">{fileName || (isImage ? 'Saved ID photo' : 'Saved PDF document')}</p></div>
      {value && <button type="button" disabled={disabled} onClick={onRemove} className={`${secondaryClass} min-h-10 gap-2 border-red-200 text-red-700 hover:border-red-300 hover:bg-red-50`}><Trash2 size={16} aria-hidden="true" />{isImage ? 'Remove photo' : 'Remove file'}</button>}
    </div>
    {isImage ? <img src={preview} alt={value ? 'Preview of selected ID photo' : 'Current ID photo'} className="max-h-72 w-full bg-slate-50 object-contain p-3 sm:max-h-96" />
      : <div className="flex items-center gap-3 p-5 text-sm text-slate-700"><FileText size={27} className="shrink-0 text-brand-700" aria-hidden="true" /><p>{value ? 'PDF selected and ready to upload.' : 'Current PDF is saved with this application.'}</p></div>}
  </div>;
}
