'use client';
import { useEffect, useState } from 'react';
import { Activity, Flame, Target, TrendingUp, Zap } from 'lucide-react';
import { Card } from '@/components/ui';
import { createClient, hasSupabase } from '@/lib/supabase';
import { challenges } from '@/lib/challenges';

type Metrics = { solved: number; xp: number; streak: number; loading: boolean };
export function DashboardMetrics() {
  const [data, setData] = useState<Metrics>({ solved: 0, xp: 0, streak: 0, loading: true });
  useEffect(() => {
    if (!hasSupabase) { setData({ solved: 0, xp: 0, streak: 0, loading: false }); return; }
    const supabase = createClient();
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) { setData({ solved: 0, xp: 0, streak: 0, loading: false }); return; }
      const [profile, progress] = await Promise.all([
        supabase.from('profiles').select('xp,current_streak').eq('id', user.id).maybeSingle(),
        supabase.from('user_progress').select('solved').eq('user_id', user.id),
      ]);
      setData({ solved: progress.data?.filter((x) => x.solved).length || 0, xp: profile.data?.xp || 0, streak: profile.data?.current_streak || 0, loading: false });
    }).catch(() => setData({ solved: 0, xp: 0, streak: 0, loading: false }));
  }, []);
  const cards = [
    { label: 'Problems solved', value: `${data.solved}`, sub: `${data.solved} of 20 challenges completed`, icon: Target },
    { label: 'Current streak', value: `${data.streak} days`, sub: data.streak ? 'Keep your momentum going' : 'Your next streak starts now', icon: Flame },
    { label: 'Total XP', value: `${data.xp}`, sub: 'Earn XP with each first solve', icon: Zap },
    { label: 'Global rank', value: '—', sub: 'Leaderboard coming soon', icon: TrendingUp },
  ];
  return <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">{cards.map((card) => <Card key={card.label} className="p-4"><div className="flex justify-between text-muted"><span className="text-[10px]">{card.label}</span><card.icon size={14} /></div><div className="mt-3 text-[23px] font-semibold">{data.loading ? <span className="inline-block h-7 w-12 animate-pulse rounded bg-white/[.06]" /> : card.value}</div><div className="mt-1 text-[9px] text-[#757d89]">{card.sub}</div></Card>)}</div>;
}

export function SubmissionActivity() {
  const [rows, setRows] = useState<{ id: string; challenge_id: string; status: string; created_at: string }[]>([]);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    if (!hasSupabase) { setLoaded(true); return; }
    const supabase = createClient();
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) { setLoaded(true); return; }
      const { data } = await supabase.from('submissions').select('id,challenge_id,status,created_at').eq('user_id', user.id).order('created_at', { ascending: false }).limit(5);
      setRows(data || []); setLoaded(true);
    }).catch(() => setLoaded(true));
  }, []);
  return <Card className="p-4">
    {!loaded ? <div className="animate-pulse text-[10px] text-muted">Loading submissions…</div> : rows.length ? <div className="space-y-3">{rows.map((row) => <div key={row.id} className="flex items-center gap-2 text-[10px]"><Activity size={13} className={row.status === 'accepted' ? 'text-lime' : 'text-[#b8c0c8]'} /><span className="flex-1 truncate">{row.challenge_id.replaceAll('-', ' ')}</span><span className="text-muted">{new Date(row.created_at).toLocaleDateString()}</span></div>)}</div> : <div className="py-2 text-center"><div className="text-[11px] font-medium">Nothing here yet</div><p className="mt-1 text-[10px] text-muted">Your judged submissions will appear here.</p></div>}
  </Card>;
}

export function DifficultyBreakdown() {
  const [solved, setSolved] = useState<string[]>([]);
  useEffect(() => {
    if (!hasSupabase) return;
    const supabase = createClient();
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) return;
      const { data } = await supabase.from('user_progress').select('challenge_id').eq('user_id', user.id).eq('solved', true);
      setSolved(data?.map((row) => row.challenge_id) || []);
    }).catch(() => undefined);
  }, []);
  return <div className="space-y-5">{(['Easy', 'Medium', 'Hard'] as const).map((level) => {
    const total = challenges.filter((challenge) => challenge.difficulty === level).length;
    const count = challenges.filter((challenge) => challenge.difficulty === level && solved.includes(challenge.id)).length;
    const color = level === 'Easy' ? '#b8c0c8' : level === 'Medium' ? '#b8c0c8' : '#b8c0c8';
    return <div key={level}><div className="mb-2 flex justify-between text-[10px]"><span className="text-[#b8bec8]">{level}</span><span className="mono text-muted">{count} / {total} solved</span></div><div className="h-1.5 rounded-full bg-[#242933]"><div className="h-full rounded-full transition-all" style={{ width: `${total ? count / total * 100 : 0}%`, background: color }} /></div></div>;
  })}</div>;
}
