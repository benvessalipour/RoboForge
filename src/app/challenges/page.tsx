'use client';

import Link from 'next/link';
import { useMemo, useState, useEffect } from 'react';
import { ArrowRight, CheckCircle2, Search } from 'lucide-react';
import { Badge, Card } from '@/components/ui';
import { categories, challenges } from '@/lib/challenges';
import { createClient, hasSupabase } from '@/lib/supabase';

export default function ChallengesPage() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All topics');
  const [difficulty, setDifficulty] = useState('All levels');
  const [status, setStatus] = useState('All');
  const [solved, setSolved] = useState<string[]>([]);
  useEffect(() => { const value = new URLSearchParams(location.search).get('category'); if (value && categories.includes(value)) setCategory(value); }, []);
  useEffect(() => {
    if (!hasSupabase) return;
    const client = createClient();
    client.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) return;
      const { data } = await client.from('user_progress').select('challenge_id').eq('user_id', user.id).eq('solved', true);
      setSolved(data?.map((row) => row.challenge_id) || []);
    }).catch(() => undefined);
  }, []);
  const items = useMemo(() => challenges.filter((challenge) =>
    (category === 'All topics' || challenge.category === category) &&
    (difficulty === 'All levels' || challenge.difficulty === difficulty) &&
    (status === 'All' || (status === 'Solved' ? solved.includes(challenge.id) : !solved.includes(challenge.id))) &&
    `${challenge.title} ${challenge.summary} ${challenge.category}`.toLowerCase().includes(search.toLowerCase()),
  ), [category, difficulty, search, solved, status]);

  return <div className="mx-auto max-w-[1080px] p-6 md:p-10 fade-in">
    <div className="flex items-end justify-between"><div><div className="mb-2 text-[10px] mono uppercase tracking-[.15em] text-lime">Practice library</div><h1 className="text-3xl font-semibold tracking-tight">Challenges</h1><p className="mt-2 text-[12px] text-muted">Build robotics intuition one well-defined problem at a time.</p></div><div className="text-[11px] mono text-muted">{challenges.length} problems</div></div>
    <Card className="mt-7 p-3"><div className="flex flex-col gap-2 lg:flex-row"><label className="relative flex-1"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search problems..." className="w-full rounded-lg border border-line bg-[#0c0f15] py-2.5 pl-9 pr-3 text-[12px] outline-none focus:border-[#697584]" /></label><select aria-label="Filter by category" value={category} onChange={(event) => setCategory(event.target.value)} className="rounded-lg border border-line bg-[#0c0f15] px-3 py-2.5 text-[11px] text-[#c9cdd5] outline-none"><option>All topics</option>{categories.map((item) => <option key={item}>{item}</option>)}</select><select aria-label="Filter by difficulty" value={difficulty} onChange={(event) => setDifficulty(event.target.value)} className="rounded-lg border border-line bg-[#0c0f15] px-3 py-2.5 text-[11px] text-[#c9cdd5] outline-none"><option>All levels</option>{['Easy','Medium','Hard'].map((item) => <option key={item}>{item}</option>)}</select><select aria-label="Filter by completion" value={status} onChange={(event) => setStatus(event.target.value)} className="rounded-lg border border-line bg-[#0c0f15] px-3 py-2.5 text-[11px] text-[#c9cdd5] outline-none"><option>All</option><option>Solved</option><option>Unsolved</option></select></div></Card>
    <div className="grid grid-cols-[44px_1fr_150px_100px] px-4 py-3 text-[9px] mono uppercase tracking-[.12em] text-[#707784]"><span>Status</span><span>Challenge</span><span>Category</span><span className="text-right">Difficulty</span></div>
    <div className="space-y-1">{items.map((challenge) => {const isSolved=solved.includes(challenge.id);return <Link key={challenge.id} href={`/challenges/${challenge.id}`} className="group grid grid-cols-[44px_1fr_150px_100px] items-center gap-1 rounded-lg border border-transparent px-4 py-4 transition hover:border-line hover:bg-panel"><div className={isSolved?'text-lime':'text-[#4d5562]'}><span className={`inline-flex h-5 w-5 items-center justify-center rounded-full border ${isSolved?'border-lime/40 bg-lime/10':'border-line'}`}>{isSolved?<CheckCircle2 size={12}/>:<span className="h-1.5 w-1.5 rounded-full bg-[#414853]"/>}</span></div><div><div className="text-[12px] font-medium transition group-hover:text-lime">{challenge.title}<ArrowRight size={12} className="ml-2 inline opacity-0 group-hover:opacity-100" /></div><div className="mt-1 line-clamp-1 text-[10px] text-muted">{challenge.summary}</div></div><div className="text-[10px] text-[#969daa]">{challenge.category}</div><div className="text-right"><Badge tone={challenge.difficulty.toLowerCase() as 'easy'|'medium'|'hard'}>{challenge.difficulty}</Badge></div></Link>})}{items.length===0&&<div className="py-16 text-center text-sm text-muted">No challenges match these filters. <button onClick={()=>{setSearch('');setCategory('All topics');setDifficulty('All levels');setStatus('All')}} className="text-lime">Clear filters</button></div>}</div>
    <div className="mt-5 flex justify-between border-t border-line pt-4 text-[10px] mono text-muted"><span>Showing {items.length} of 20 challenges</span><span>Progress syncs after sign in</span></div>
  </div>;
}
