import { useState } from 'react';
import { Droplets, Zap } from 'lucide-react';
import { pesos } from '../services/records';
import { Field, buttonClass, inputClass } from './RecordForm';

const currentMonth = () => {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
};

function amountCents(value) {
  if (value === '') return 0;
  if (!/^\d{1,8}(\.\d{1,2})?$/.test(String(value))) return null;
  const [whole, fraction = ''] = String(value).split('.');
  return Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
}

function split(total, count) {
  if (!count || total === null) return [];
  const base = Math.floor(total / count);
  return Array.from({ length: count }, (_, index) => base + (index < total % count ? 1 : 0));
}

export default function UtilityBills({ tenants, bills, busy, onCreate }) {
  const [form, setForm] = useState({ room_id: '', billing_period: currentMonth(), due_date: '', electricity_total: '', water_total: '' });
  const [edits, setEdits] = useState({});
  const rooms = [...new Map(tenants.map(person => [person.room_id, { id: person.room_id, number: person.room_number }])).values()]
    .sort((a, b) => String(a.number).localeCompare(String(b.number), undefined, { numeric: true }));
  const people = tenants.filter(person => String(person.room_id) === form.room_id).sort((a, b) => a.id - b.id);
  const electricity = amountCents(form.electricity_total);
  const water = amountCents(form.water_total);
  const electricityParts = split(electricity, people.length);
  const waterParts = split(water, people.length);
  const shares = people.map((person, index) => ({
    assignment_id: person.id,
    electricity: edits[person.id]?.electricity ?? ((electricityParts[index] ?? 0) / 100).toFixed(2),
    water: edits[person.id]?.water ?? ((waterParts[index] ?? 0) / 100).toFixed(2),
  }));
  const shareValue = value => value === '' ? null : amountCents(value);
  const validShares = shares.every(share => shareValue(share.electricity) !== null && shareValue(share.water) !== null);
  const electricitySum = shares.reduce((sum, share) => sum + (shareValue(share.electricity) ?? 0), 0);
  const waterSum = shares.reduce((sum, share) => sum + (shareValue(share.water) ?? 0), 0);
  const balanced = validShares && electricitySum === electricity && waterSum === water;
  const duplicate = people.some(person => bills.some(bill => Number(bill.assignment_id) === Number(person.id)
    && bill.billing_period === form.billing_period
    && ((electricity > 0 && bill.title === 'Electricity') || (water > 0 && bill.title === 'Water'))));
  const canCreate = people.length > 0 && electricity !== null && water !== null && (electricity > 0 || water > 0)
    && balanced && !duplicate;

  function changeTotal(key, value) {
    setForm(current => ({ ...current, [key]: value }));
    setEdits({});
  }

  function create(event) {
    event.preventDefault();
    if (!canCreate) return;
    onCreate({
      ...form,
      electricity_total: form.electricity_total || '0',
      water_total: form.water_total || '0',
      shares,
    }, () => {
      setForm(current => ({ ...current, electricity_total: '', water_total: '' }));
      setEdits({});
    });
  }

  return <section className="overflow-hidden rounded-[22px] border border-slate-200 bg-white shadow-[0_10px_28px_rgba(11,37,69,0.06)]">
    <div className="h-1 bg-gradient-to-r from-brand-500 via-brand-700 to-[#0b2545]" />
    <div className="border-b border-brand-100 bg-gradient-to-r from-[#edf8f5] via-white to-[#eef6fb] px-5 py-5 sm:px-6">
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand-700">Utility billing</p>
      <h2 className="mt-1 text-xl font-bold text-[#0b2545]">Electricity and water by room</h2>
      <p className="mt-1 text-sm text-slate-600">Enter one room’s total charges, then review each tenant’s share.</p>
    </div>
    <form onSubmit={create} className="space-y-5 p-5 sm:p-6">
      <fieldset disabled={busy} className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="block text-[15px] font-semibold text-slate-700">Room<select required className={inputClass} value={form.room_id} onChange={event => { setForm(current => ({ ...current, room_id: event.target.value, electricity_total: '', water_total: '' })); setEdits({}); }}><option value="">Choose a room</option>{rooms.map(room => <option key={room.id} value={room.id}>Room {room.number}</option>)}</select></label>
          <Field label="Billing month" type="month" required value={form.billing_period} onChange={event => setForm(current => ({ ...current, billing_period: event.target.value }))} />
          <Field label="Due date" type="date" required value={form.due_date} onChange={event => setForm(current => ({ ...current, due_date: event.target.value }))} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <ChargeCard title="Electricity" hint="Total charge for this room" icon={Zap} tone="blue" value={form.electricity_total} onChange={value => changeTotal('electricity_total', value)} />
          <ChargeCard title="Water" hint="Total charge for this room" icon={Droplets} tone="teal" value={form.water_total} onChange={value => changeTotal('water_total', value)} />
        </div>
        {!rooms.length ? <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">Assign tenants to rooms before creating utility bills.</p> : !form.room_id ? <p className="text-sm text-slate-600">Choose a room to see its occupants and their shares.</p> : <div className="overflow-hidden rounded-2xl border border-brand-100">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-gradient-to-r from-brand-50 to-[#eef6fb] px-4 py-3"><div><h3 className="font-bold text-[#0b2545]">Share preview</h3><p className="text-xs text-slate-600">You can adjust the amounts before creating bills.</p></div><span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-brand-800 shadow-sm">{people.length} {people.length === 1 ? 'tenant' : 'tenants'}</span></div>
          <div className="space-y-3 p-3 sm:p-4">{people.map((person, index) => <div key={person.id} className="grid items-center gap-3 rounded-xl bg-[#f6faf9] p-4 sm:grid-cols-[minmax(0,1fr)_minmax(130px,180px)_minmax(130px,180px)]">
            <div className="flex min-w-0 items-center gap-3 self-center">{person.photo ? <img src={person.photo} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover" /> : <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-100 font-bold text-brand-800" aria-hidden="true">{person.full_name?.charAt(0) || 'T'}</span>}<div className="min-w-0"><p className="truncate font-semibold text-[#0b2545]">{person.full_name}</p><p className="text-xs text-slate-600">Room {person.room_number}</p></div></div>
            <Field label="Electricity share (PHP)" aria-label={`Electricity share for ${person.full_name}`} type="number" min="0" max="99999999.99" step="0.01" value={shares[index].electricity} onChange={event => setEdits(current => ({ ...current, [person.id]: { ...current[person.id], electricity: event.target.value } }))} />
            <Field label="Water share (PHP)" aria-label={`Water share for ${person.full_name}`} type="number" min="0" max="99999999.99" step="0.01" value={shares[index].water} onChange={event => setEdits(current => ({ ...current, [person.id]: { ...current[person.id], water: event.target.value } }))} />
          </div>)}</div>
        </div>}
        <div className="grid gap-3 sm:grid-cols-2">
          <p className="flex items-center justify-between gap-3 rounded-xl bg-[#eef6fb] px-4 py-3 text-sm text-[#174d69]"><span className="inline-flex items-center gap-2 font-semibold"><Zap size={17} aria-hidden="true" />Electricity assigned</span><strong>{pesos(electricitySum / 100)} <span className="font-normal text-slate-600">/ {pesos((electricity ?? 0) / 100)}</span></strong></p>
          <p className="flex items-center justify-between gap-3 rounded-xl bg-brand-50 px-4 py-3 text-sm text-brand-800"><span className="inline-flex items-center gap-2 font-semibold"><Droplets size={17} aria-hidden="true" />Water assigned</span><strong>{pesos(waterSum / 100)} <span className="font-normal text-slate-600">/ {pesos((water ?? 0) / 100)}</span></strong></p>
        </div>
        {!balanced && <p role="alert" className="text-sm font-semibold text-amber-800">The tenant shares must add up to the room totals.</p>}
        {duplicate && <p role="alert" className="text-sm font-semibold text-amber-800">An Electricity or Water bill already exists for a tenant in this room and month.</p>}
        <button className={`${buttonClass} min-h-11`} disabled={busy || !canCreate}>{busy ? 'Creating…' : 'Create room utility bills'}</button>
        <p className="text-xs text-slate-600">Only nonzero shares become bills. Tenants pay through the usual payment page.</p>
      </fieldset>
    </form>
  </section>;
}

function ChargeCard({ title, hint, icon: Icon, tone, value, onChange }) {
  const style = tone === 'blue'
    ? { card: 'bg-gradient-to-br from-[#e4f1f8] to-[#f3f9fc]', icon: 'bg-[#d2e8f4] text-[#175875]', text: 'text-[#174d69]' }
    : { card: 'bg-gradient-to-br from-[#ddf2ec] to-[#f1faf7]', icon: 'bg-[#c6e9dd] text-brand-800', text: 'text-brand-800' };
  return <div className={`rounded-2xl border-0 p-5 shadow-[0_8px_22px_rgba(11,37,69,0.07)] ${style.card}`}>
    <div className="flex items-center gap-3"><span className={`grid h-11 w-11 place-items-center rounded-xl ${style.icon}`}><Icon size={22} aria-hidden="true" /></span><div><h3 className={`font-bold ${style.text}`}>{title}</h3><p className="text-xs text-slate-600">{hint}</p></div></div>
    <div className="mt-4"><Field label={`Room ${title.toLowerCase()} total (PHP)`} type="number" min="0" max="99999999.99" step="0.01" value={value} onChange={event => onChange(event.target.value)} /></div>
  </div>;
}
