import Link from 'next/link';
import { ArrowRight, ArrowUpRight, Flame } from 'lucide-react';
import { Badge, Card, SectionHeading } from '@/components/ui';
import { DashboardMetrics, DifficultyBreakdown, SubmissionActivity } from '@/components/dashboard-metrics';
import { challenges } from '@/lib/challenges';

export default function Dashboard() {
  const recommendations = [challenges[8], challenges[1], challenges[17]];
  return <div className="mx-auto max-w-[1100px] p-6 md:p-10 fade-in">
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div><div className="mb-2 text-[10px] mono uppercase tracking-[.15em] text-lime">ENGINEERING / OVERVIEW</div><h1 className="text-3xl font-semibold tracking-tight">Engineering workspace</h1><p className="mt-2 text-[12px] text-muted">Progress and recent work from your robotics practice.</p></div>
      <Link href="/challenges" className="rounded-lg bg-lime px-4 py-2.5 text-[11px] font-bold text-ink">Solve a challenge <ArrowRight className="ml-1 inline" size={13} /></Link>
    </div>
    <DashboardMetrics />
    <div className="mt-7 grid gap-4 lg:grid-cols-[1.4fr_.8fr]">
      <Card className="p-5"><SectionHeading eyebrow="Your journey" title="Progress by difficulty" /><DifficultyBreakdown /><div className="mt-5 flex justify-between border-t border-line pt-4 text-[10px] text-muted"><span>Completion updates after each accepted submission.</span><Link className="text-lime" href="/challenges">View all <ArrowRight className="inline" size={12} /></Link></div></Card>
      <Card className="p-5"><SectionHeading eyebrow="Execution cadence" title="Daily practice" /><div className="flex min-h-[112px] items-center gap-5 border-y border-line py-5"><div className="mono text-[36px] text-[#c5cbd1]">∅</div><div><div className="text-[12px] font-medium">No activity recorded</div><div className="mt-1 max-w-[220px] text-[10px] leading-5 text-muted">Accepted submissions build your streak and appear in your work log.</div></div></div><Link href="/challenges" className="mt-4 inline-block text-[10px] text-[#c6ccd2] hover:text-white">Open challenge catalog →</Link></Card>
    </div>
    <div className="mt-7 grid gap-4 lg:grid-cols-[1.4fr_.8fr]">
      <div><SectionHeading eyebrow="Picked for you" title="Recommended challenges"><Link href="/challenges" className="text-[10px] text-muted">Browse all <ArrowRight className="inline" size={12} /></Link></SectionHeading><div className="space-y-2">{recommendations.map((challenge) => <Link href={`/challenges/${challenge.id}`} key={challenge.id}><Card className="flex items-center gap-4 p-4 transition hover:border-[#4a5360]"><div className="grid h-8 w-8 place-items-center rounded-lg bg-white/[.04] text-[11px] mono text-[#aeb4bf]">{String(challenges.indexOf(challenge) + 1).padStart(2, '0')}</div><div className="flex-1"><div className="text-[12px] font-medium">{challenge.title}</div><div className="mt-1 text-[10px] text-muted">{challenge.category}</div></div><Badge tone={challenge.difficulty.toLowerCase() as 'easy'|'medium'|'hard'}>{challenge.difficulty}</Badge><ArrowRight size={14} className="text-muted" /></Card></Link>)}</div></div>
      <div><SectionHeading eyebrow="Recent activity" title="Your submissions" /><SubmissionActivity /></div>
    </div>
    <div className="mt-7 flex items-center justify-between gap-4 rounded-xl border border-[#343b47] bg-[#141920] px-5 py-4"><div><div className="text-[12px] font-medium">Save your progress across devices</div><div className="mt-1 text-[10px] text-muted">Sign in to sync submissions, XP, and streaks.</div></div><Link href="/auth" className="shrink-0 rounded-lg border border-line px-3 py-2 text-[10px] hover:bg-white/[.04]">Account <ArrowUpRight className="inline" size={12} /></Link></div>
  </div>;
}
