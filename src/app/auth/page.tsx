'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Code2, LoaderCircle } from 'lucide-react';
import { createClient, hasSupabase } from '@/lib/supabase';

export default function AuthPage() {
  const [mode, setMode] = useState<'login' | 'signup'>('signup');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  async function submit(event: FormEvent) {
    event.preventDefault(); setMessage('');
    if (!hasSupabase) { setMessage('Authentication is not configured. Add the Supabase URL and anon key to your environment.'); return; }
    setBusy(true);
    try {
      const supabase = createClient();
      const { error } = mode === 'signup'
        ? await supabase.auth.signUp({ email, password, options: { emailRedirectTo: `${location.origin}/auth` } })
        : await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      if (mode === 'signup') setMessage('Account created. Check your email to confirm your address, then sign in.');
      else {
        setMessage('Signed in. Redirecting…');
        const target = new URLSearchParams(location.search).get('next');
        router.push(target?.startsWith('/') && !target.startsWith('//') ? target : '/dashboard');
      }
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Authentication failed.'); }
    finally { setBusy(false); }
  }
  return <div className="grid min-h-screen lg:grid-cols-2">
    <div className="grid-bg hidden flex-col justify-between border-r border-line p-12 lg:flex"><Link href="/" className="flex items-center gap-2 font-bold"><span className="grid h-8 w-8 place-items-center rounded-lg bg-lime text-ink"><Code2 size={17} /></span>RoboCode</Link><div><div className="mb-4 text-[10px] mono uppercase tracking-[.15em] text-lime">Engineering is a practice</div><h1 className="max-w-[500px] text-4xl font-semibold leading-tight">A better way to build your robotics intuition.</h1><p className="mt-5 max-w-[400px] text-sm leading-7 text-muted">Solve practical problems, get instant feedback, and make progress you can see.</p></div><div className="text-[10px] text-muted">© 2026 RoboCode · Demo platform</div></div>
    <div className="flex flex-col p-6"><Link href="/" className="flex items-center gap-2 font-bold lg:hidden"><span className="grid h-8 w-8 place-items-center rounded-lg bg-lime text-ink"><Code2 size={17} /></span>RoboCode</Link><div className="m-auto w-full max-w-[360px]"><Link href="/" className="text-[10px] text-muted hover:text-white"><ArrowLeft className="mr-1 inline" size={12} />Back to home</Link><h2 className="mt-7 text-2xl font-semibold">{mode === 'signup' ? 'Create your account' : 'Welcome back'}</h2><p className="mt-2 text-[11px] text-muted">{mode === 'signup' ? 'Start practicing robotics today.' : 'Sign in to continue your progress.'}</p>
      <form onSubmit={submit} className="mt-7 space-y-4"><label className="block text-[10px] text-[#c2c7d0]">Email address<input required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className="mt-2 block w-full rounded-lg border border-line bg-panel px-3 py-3 text-[12px] outline-none focus:border-[#687484]" placeholder="you@example.com" /></label><label className="block text-[10px] text-[#c2c7d0]">Password<input required minLength={8} type="password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} value={password} onChange={(event) => setPassword(event.target.value)} className="mt-2 block w-full rounded-lg border border-line bg-panel px-3 py-3 text-[12px] outline-none focus:border-[#687484]" placeholder="At least 8 characters" /></label><button disabled={busy} className="w-full rounded-lg bg-lime py-3 text-[11px] font-bold text-ink disabled:opacity-60">{busy ? <LoaderCircle className="inline animate-spin" size={14} /> : mode === 'signup' ? 'Create account' : 'Sign in'}</button></form>
      {message && <div role="status" className="mt-4 rounded-lg border border-line bg-panel p-3 text-[10px] text-[#c6ccd6]">{message}</div>}<div className="mt-5 text-center text-[10px] text-muted">{mode === 'signup' ? 'Already have an account?' : 'New to RoboCode?'} <button onClick={() => { setMode(mode === 'signup' ? 'login' : 'signup'); setMessage(''); }} className="text-lime">{mode === 'signup' ? 'Sign in' : 'Create an account'}</button></div><p className="mt-7 text-center text-[9px] leading-5 text-[#69717d]">Your progress syncs securely to your RoboCode account. Authentication is powered by Supabase.</p>
    </div></div>
  </div>;
}
