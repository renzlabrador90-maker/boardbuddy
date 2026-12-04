import { useEffect, useState } from 'react';
import { Building2, Camera, Save, ScrollText } from 'lucide-react';
import api from '../services/api';
import { Field, PhotoInput, Notice, buttonClass } from '../components/RecordForm';
import { errorMessage } from '../services/records';

const fieldClass = 'mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-100';

export default function PropertyPage() {
  const [form, setForm] = useState({ name: '', address: '', phone: '', house_rules: '', photo: null });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    let active = true;
    api.get('/property')
      .then(({ data }) => { if (active && data) setForm(data); })
      .catch(e => { if (active) setError(errorMessage(e)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const change = (key, value) => setForm(current => ({ ...current, [key]: value }));

  async function save(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await api.put('/property', form);
      setMessage('Boarding house details saved.');
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return <div className="mx-auto max-w-6xl space-y-6 rounded-[28px] border border-white bg-gradient-to-br from-[#f0faf8] via-[#f6fafc] to-[#f1f4fb] p-4 shadow-sm sm:p-6 lg:p-8">
    <header className="rounded-[24px] bg-gradient-to-r from-[#0b2545] via-[#0d4551] to-[#087b72] p-6 text-white shadow-[0_14px_30px_rgba(11,37,69,0.15)] sm:p-8 lg:p-9">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-teal-100">Property</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-[2.15rem]">Boarding House Rules</h1>
      <p className="mt-2 max-w-2xl text-[15px] leading-6 text-white/90">Keep your boarding house details, photo, and rules clear for your tenants.</p>
    </header>
    <Notice error={error} message={message} />
    {loading ? <p role="status" className="text-sm text-slate-600">Loading property details…</p> : <form onSubmit={save}>
      <fieldset disabled={busy} className="space-y-6">
        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
          <div className="space-y-6">
            <PropertyPanel icon={Building2} title="Boarding house details" description="The contact details tenants can see.">
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Boarding house name" className={fieldClass} required maxLength={150} value={form.name} onChange={e => change('name', e.target.value)} />
                <Field label="Contact number" className={fieldClass} maxLength={30} value={form.phone || ''} onChange={e => change('phone', e.target.value)} />
                <div className="sm:col-span-2">
                  <Field label="Address" className={fieldClass} required maxLength={500} value={form.address} onChange={e => change('address', e.target.value)} />
                </div>
              </div>
            </PropertyPanel>
            <PropertyPanel icon={ScrollText} title="House rules" description="Rules that tenants can read from their account.">
              <label className="sr-only" htmlFor="house-rules">House rules</label>
              <textarea id="house-rules" className={fieldClass} rows={7} maxLength={10000} value={form.house_rules || ''} onChange={e => change('house_rules', e.target.value)} placeholder="Write your boarding house rules here." />
            </PropertyPanel>
          </div>
          <PropertyPanel icon={Camera} title="Property photo" description="Help tenants recognize your boarding house.">
            <PhotoInput label="Boarding house photo" hint="JPEG or PNG, up to 2 MB." value={form.photo} onChange={value => change('photo', value)} onError={setError} disabled={busy} widePreview primaryButton compact />
          </PropertyPanel>
        </div>
        <div className="flex justify-end border-t border-slate-200 pt-5">
          <button type="submit" className={`${buttonClass} inline-flex min-h-11 items-center gap-2 px-6 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700`}>
            <Save size={17} aria-hidden="true" />{busy ? 'Saving…' : 'Save property details'}
          </button>
        </div>
      </fieldset>
    </form>}
  </div>;
}

function PropertyPanel({ icon: Icon, title, description, children }) {
  return <section className="overflow-hidden rounded-[22px] border border-slate-200 bg-white shadow-[0_10px_28px_rgba(11,37,69,0.07)]">
    <div className="h-1 bg-gradient-to-r from-brand-600 to-[#0b2545]" />
    <div className="flex items-start gap-3 border-b border-slate-100 bg-gradient-to-r from-white to-[#f3faf8] px-5 py-5 sm:px-6">
      <span className="rounded-xl bg-brand-50 p-2.5 text-brand-700"><Icon size={20} aria-hidden="true" /></span>
      <div>
        <h2 className="text-base font-bold text-[#0b2545] sm:text-lg">{title}</h2>
        <p className="mt-1 text-sm text-slate-500">{description}</p>
      </div>
    </div>
    <div className="p-5 sm:p-6">{children}</div>
  </section>;
}
