'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Award, Clock3, LockKeyhole, Target, Trophy } from 'lucide-react';
import { Card } from '@/components/ui';
import { categories, challenges } from '@/lib/challenges';
import { createClient, hasSupabase } from '@/lib/supabase';

type Progress = { challenge_id: string; solved: boolean };
type Submission = { id: string; challenge_id: string; status: string; created_at: string };
const awards = [
  { id: 'first-steps', name: 'First Steps', desc: 'Solve your first challenge', icon: Target },
  { id: 'on-a-roll', name: 'On a Roll', desc: 'Build a 3-day streak', icon: Clock3 },
  { id: 'frame-of-reference', name: 'Frame of Reference', desc: 'Solve 5 transformation problems', icon: Award },
  { id: 'robotics-ready', name: 'Robotics Ready', desc: 'Complete 10 challenges', icon: Trophy },
];

export function ProfileData() {
  const [profile, setProfile] = useState<{ display_name: string | null; xp: number; current_streak: number } | null>(null);
  const [progress, setProgress] = useState<Progress[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [earned, setEarned] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!hasSupabase) { setLoading(false); return; }
    const client = createClient();
    client.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) { setLoading(false); return; }
      const [p, pr, s, a] = await Promise.all([
        client.from('profiles').select('display_name,xp,current_streak').eq('id', user.id).maybeSingle(),
        client.from('user_progress').select('challenge_id,solved').eq('user_id', user.id),
        client.from('submissions').select('id,challenge_id,status,created_at').eq('user_id', user.id).order('created_at', { ascending: false }).limit(10),
        client.from('user_achievements').select('achievement_id').eq('user_id', user.id),
      ]);
      setProfile(p.data); setProgress(pr.data || []); setSubmissions(s.data || []); setEarned(a.data?.map((row) => row.achievement_id) || []); setLoading(false);
    }).catch(() => setLoading(false));
  }, []);
  const solvedIds = progress.filter((item) => item.solved).map((item) => item.challenge_id);
  return <>
    <div className="grid gap-4 md:grid-cols-[.8fr_1.2fr]">
      <Card className="p-5"><div className="flex items-center gap-4"><div className="grid h-14 w-14 place-items-center rounded-full bg-[#242933] text-lg font-bold text-lime">{profile?.display_name?.slice(0, 1).toUpperCase() || 'RC'}</div><div><div className="font-semibold">{loading ? 'Loading profile…' : profile?.display_name || 'Engineer profile'}</div><div className="mt-1 text-[10px] text-muted">{hasSupabase ? 'RoboCode member' : 'Demo profile'}</div></div></div><div className="mt-5 grid grid-cols-3 border-t border-line pt-4"><div><div className="text-[19px] font-semibold">{solvedIds.length}</div><div className="text-[9px] text-muted">Solved</div></div><div><div className="text-[19px] font-semibold">{profile?.xp || 0}</div><div className="text-[9px] text-muted">XP</div></div><div><div className="text-[19px] font-semibold">{profile?.current_streak || 0}</div><div className="text-[9px] text-muted">Day streak</div></div></div>{!hasSupabase && <Link href="/auth" className="mt-5 block rounded-lg border border-line py-2.5 text-center text-[10px] hover:bg-white/[.04]">Create an account to save progress</Link>}</Card>
      <Card className="p-5"><div className="mb-5"><div className="mb-2 text-[10px] mono uppercase tracking-[.15em] text-lime">Topic mastery</div><h2 className="text-[17px] font-semibold">Progress by category</h2></div><div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">{categories.map((category) => {const topic=challenges.filter((item)=>item.category===category);const count=topic.filter((item)=>solvedIds.includes(item.id)).length;return <div key={category}><div className="mb-2 flex justify-between text-[10px]"><span>{category}</span><span className="text-muted">{count}/{topic.length}</span></div><div className="h-1 rounded bg-[#252a34]"><div className="h-full rounded bg-lime transition-all" style={{width:`${topic.length?count/topic.length*100:0}%`}}/></div></div>;})}</div></Card>
    </div>
    <div id="achievements" className="mt-7 grid gap-4 lg:grid-cols-[1.1fr_.9fr]">
      <div><div className="mb-4"><div className="mb-2 text-[10px] mono uppercase tracking-[.15em] text-lime">Milestones</div><h2 className="text-[19px] font-semibold">Achievements</h2></div><div className="grid gap-3 sm:grid-cols-2">{awards.map((award)=>{const Icon=award.icon;const unlocked=earned.includes(award.id);return <Card key={award.id} className={`flex items-center gap-3 p-4 ${unlocked?'border-lime/30':'opacity-70'}`}><div className={`grid h-9 w-9 place-items-center rounded-lg ${unlocked?'bg-lime/10 text-lime':'bg-white/[.04] text-[#7d8491]'}`}><Icon size={16}/></div><div className="flex-1"><div className="text-[11px] font-medium">{award.name}</div><div className="mt-1 text-[9px] text-muted">{award.desc}</div></div>{unlocked?<span className="text-[9px] text-lime">Earned</span>:<LockKeyhole size={13} className="text-[#535b67]"/>}</Card>;})}</div></div>
      <div><div className="mb-4"><div className="mb-2 text-[10px] mono uppercase tracking-[.15em] text-lime">Recent work</div><h2 className="text-[19px] font-semibold">Submission history</h2></div><Card className="p-4">{loading?<div className="text-[10px] text-muted">Loading submissions…</div>:submissions.length?<div className="space-y-3">{submissions.map((item)=><div key={item.id} className="flex items-center gap-2 text-[10px]"><span className={item.status==='accepted'?'text-lime':'text-[#b8c0c8]'}>{item.status==='accepted'?'✓':'•'}</span><Link className="flex-1 capitalize hover:text-lime" href={`/challenges/${item.challenge_id}`}>{item.challenge_id.replaceAll('-',' ')}</Link><span className="text-muted">{new Date(item.created_at).toLocaleDateString()}</span></div>)}</div>:<div className="py-4 text-center"><Clock3 size={18} className="mx-auto text-muted"/><div className="mt-3 text-[11px]">No submissions yet</div><p className="mt-1 text-[10px] text-muted">Complete a challenge to start your history.</p></div>}</Card></div>
    </div>
  </>;
}
