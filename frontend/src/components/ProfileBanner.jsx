export default function ProfileBanner({ user }) {
  return (
    <section className="mb-6 flex flex-wrap items-center gap-5 rounded-2xl bg-gradient-to-r from-[#0b2545] to-brand-800 p-6 text-white shadow-sm sm:p-8" aria-label="Your account">
      {user.photo ? <img src={user.photo} alt={`${user.full_name}'s profile`} className="h-20 w-20 rounded-2xl object-cover ring-4 ring-white/20" /> : <span className="flex h-20 w-20 items-center justify-center rounded-2xl bg-white/15 text-3xl font-bold" aria-hidden="true">{user.full_name.charAt(0).toUpperCase()}</span>}
      <div className="min-w-0 flex-1"><h2 className="break-words text-2xl font-bold">{user.full_name}</h2><p className="mt-1 break-all text-sm text-white/80">{user.email}</p><span className="mt-3 inline-flex rounded-full bg-white/15 px-3 py-1 text-xs font-semibold capitalize">{user.role} account</span></div>
    </section>
  );
}
