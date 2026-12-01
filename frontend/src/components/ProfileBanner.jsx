import { PageBanner } from './AppUI';

export default function ProfileBanner({ user }) {
  return <div className="mb-6">
    <PageBanner eyebrow="Account" title="My profile" description="Keep your account details and profile photo up to date." action={<div className="flex min-w-0 max-w-full items-center gap-3 rounded-2xl border border-white/20 bg-white/10 p-3 text-white" aria-label="Your account">
      {user.photo ? <img src={user.photo} alt={`${user.full_name}'s profile`} className="h-14 w-14 shrink-0 rounded-xl object-cover ring-2 ring-white/20" /> : <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-white/15 text-2xl font-bold" aria-hidden="true">{user.full_name.charAt(0).toUpperCase()}</span>}
      <div className="min-w-0"><p className="break-words text-base font-bold">{user.full_name}</p><p className="break-all text-xs text-white/80">{user.email || `@${user.username}`}</p><p className="mt-1 text-xs font-semibold capitalize text-teal-100">{user.role} account</p></div>
    </div>} />
  </div>;
}
