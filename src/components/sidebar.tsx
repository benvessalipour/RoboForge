'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Activity, Boxes, ChartNoAxesColumn, Code2, LogOut, Menu, Settings, Trophy } from 'lucide-react';
import { useEffect, useState } from 'react';
import { createClient, hasSupabase } from '@/lib/supabase';

const links = [
  { href: '/dashboard', label: 'Overview', icon: ChartNoAxesColumn },
  { href: '/challenges', label: 'Challenges', icon: Code2 },
  { href: '/profile', label: 'Your progress', icon: Activity },
];

export function Sidebar() {
  const path = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState<string | null>(null);
  useEffect(() => {
    if (!hasSupabase) return;
    const client = createClient();
    client.auth.getUser().then(({ data }) => setEmail(data.user?.email || null));
    const { data: listener } = client.auth.onAuthStateChange((_event, session) => setEmail(session?.user.email || null));
    return () => listener.subscription.unsubscribe();
  }, []);
  async function logout() {
    if (hasSupabase) await createClient().auth.signOut();
    setEmail(null); router.push('/'); router.refresh();
  }
  return <>
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-line bg-ink/95 px-5 backdrop-blur md:hidden">
      <Link href="/" className="flex items-center gap-2 font-bold"><span className="grid h-7 w-7 place-items-center rounded-lg bg-lime text-ink"><Code2 size={16} /></span>RoboCode</Link>
      <button onClick={() => setOpen(!open)} aria-label="Toggle navigation" className="p-2"><Menu size={20} /></button>
    </header>
    <aside className={`${open ? 'block' : 'hidden'} fixed left-0 top-16 z-20 h-[calc(100vh-64px)] w-[248px] shrink-0 flex-col border-r border-line bg-[#0d0f15] md:sticky md:top-0 md:flex md:h-screen`}>
      <Link href="/" className="hidden h-[72px] items-center gap-3 border-b border-line px-6 md:flex"><span className="grid h-8 w-8 place-items-center rounded-[10px] bg-lime text-ink"><Code2 size={17} strokeWidth={2.5} /></span><span className="text-[16px] font-bold tracking-tight">RoboCode<span className="text-lime">.</span></span><span className="ml-auto rounded border border-line px-1.5 py-1 text-[9px] mono uppercase text-muted">Beta</span></Link>
      <div className="px-4 pt-7"><div className="mb-3 px-2 text-[10px] mono uppercase tracking-[.15em] text-[#666d79]">Workspace</div><nav className="space-y-1">{links.map(({ href, label, icon: Icon }) => <Link onClick={() => setOpen(false)} key={href} href={href} className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] transition ${path === href || path.startsWith(`${href}/`) ? 'bg-white/[.07] text-white' : 'text-[#939aa7] hover:bg-white/[.04] hover:text-white'}`}><Icon size={16} className={path === href ? 'text-lime' : ''} />{label}{label === 'Challenges' && <span className="ml-auto text-[10px] mono text-[#747b88]">20</span>}</Link>)}</nav></div>
      <div className="px-4 pt-8"><div className="mb-3 px-2 text-[10px] mono uppercase tracking-[.15em] text-[#666d79]">Learn</div><Link href="/challenges?category=Transformations" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] text-[#939aa7] hover:bg-white/[.04]"><Boxes size={16} />Topics</Link><Link href="/profile#achievements" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] text-[#939aa7] hover:bg-white/[.04]"><Trophy size={16} />Achievements</Link></div>
      <div className="mt-auto p-4"><div className="mb-4 rounded-xl border border-line bg-white/[.025] p-3.5"><div className="flex items-center gap-2 text-[12px] font-medium"><span className="h-2 w-2 rounded-full bg-lime shadow-[0_0_10px_#d7dce1]" />Keep your streak alive</div><p className="mb-3 mt-2 text-[11px] leading-relaxed text-muted">One small challenge a day adds up.</p><Link className="text-[11px] text-lime" href="/challenges">Find a challenge →</Link></div>
        <div className="flex items-center gap-2.5 px-2 py-2"><div className="grid h-8 w-8 place-items-center rounded-full bg-[#242933] text-[11px] font-bold text-lime">{email ? email.slice(0, 1).toUpperCase() : 'RC'}</div><div className="min-w-0 flex-1"><div className="truncate text-[12px] font-medium">{email || 'Guest engineer'}</div><div className="text-[10px] text-muted">{email ? 'Signed in' : 'Local demo'}</div></div>{email ? <button aria-label="Log out" title="Log out" onClick={logout} className="text-muted hover:text-white"><LogOut size={15} /></button> : <Link aria-label="Account" href="/auth" className="text-muted hover:text-white"><Settings size={15} /></Link>}</div>
      </div>
    </aside>
  </>;
}
