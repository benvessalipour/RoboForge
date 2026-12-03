import Link from 'next/link';
import { ArrowRight, ArrowUpRight, Boxes, Check, Code2, MoveUpRight, Radio, ScanLine } from 'lucide-react';
import { categories, challenges } from '@/lib/challenges';
import { Badge, Card } from '@/components/ui';

const topicIcons = [ScanLine, Boxes, Radio, MoveUpRight];

export default function Home() {
  const activeTracks = new Set(challenges.map((challenge) => challenge.category)).size;
  return <div className="min-h-screen">
    <div className="mx-auto max-w-[1200px] px-6 md:px-12">
      <header className="flex h-[74px] items-center justify-between border-b border-line/70">
        <Link href="/" className="flex items-center gap-2 font-bold"><span className="grid h-8 w-8 place-items-center rounded-lg bg-lime text-ink"><Code2 size={17} /></span>RoboCode</Link>
        <nav className="hidden items-center gap-7 text-[12px] text-muted sm:flex"><Link href="#challenges" className="hover:text-white">Challenges</Link><Link href="#topics" className="hover:text-white">Topics</Link><Link href="/dashboard" className="hover:text-white">Dashboard</Link></nav>
        <div className="flex gap-2"><Link href="/auth" className="px-3 py-2 text-[12px] text-muted hover:text-white">Log in</Link><Link href="/challenges" className="rounded-lg bg-lime px-4 py-2 text-[12px] font-semibold text-ink hover:bg-[#f4f4f5]">Start practicing <ArrowRight className="ml-1 inline" size={14} /></Link></div>
      </header>

      <section className="grid items-center gap-12 py-20 md:py-28 lg:grid-cols-[1.05fr_.95fr]">
        <div className="fade-in">
          <div className="inline-flex items-center gap-2 rounded-full border border-line px-3 py-1.5 text-[10px] mono uppercase tracking-[.14em] text-[#aeb4bf]"><span className="h-1.5 w-1.5 rounded-full bg-lime" />A new way to practice robotics</div>
          <h1 className="mt-7 max-w-[650px] font-[Manrope] text-[48px] font-semibold leading-[1.04] tracking-[-.055em] md:text-[64px]">Master Robotics.<br /><span className="text-lime">One Challenge</span><br />at a Time.</h1>
          <p className="mt-6 max-w-[470px] text-[14px] leading-7 text-[#9299a6]">Build real robotics skills through hands-on Python challenges. From coordinate frames to motion planning, learn by solving the problems engineers actually face.</p>
          <div className="mt-8 flex items-center gap-3"><Link href="/challenges" className="inline-flex items-center gap-2 rounded-lg bg-lime px-5 py-3 text-[12px] font-bold text-ink hover:bg-[#f4f4f5]">Start practicing <ArrowRight size={15} /></Link><Link href="/dashboard" className="px-4 py-3 text-[12px] text-[#b3b8c2] hover:text-white">Explore dashboard <ArrowUpRight className="ml-1 inline" size={14} /></Link></div>
          <div className="mt-10 flex flex-wrap items-center gap-6 text-[10px] mono text-[#777e8a]"><span><Check className="mr-1 inline text-lime" size={13} />Python challenges</span><span><Check className="mr-1 inline text-lime" size={13} />Instant feedback</span><span><Check className="mr-1 inline text-lime" size={13} />Built for robotics</span></div>
        </div>

        <div className="relative">
          <div className="absolute -inset-8 rounded-full bg-lime/[.035] blur-3xl" />
          <Card className="relative overflow-hidden border-[#303642] shadow-2xl">
            <div className="flex h-10 items-center gap-1.5 border-b border-line px-4"><span className="crosshair h-4 w-4" /><span className="ml-2 text-[10px] mono text-muted">EDITOR PREVIEW / FK_02.PY</span><span className="ml-auto text-[9px] mono text-[#657079]">FRAME BASE → TOOL</span></div>
            <div className="grid grid-cols-[36px_1fr] p-5 text-[12px] leading-[2.1] mono">
              <div className="select-none pr-4 text-right text-[#454b56]">{Array.from({ length: 11 }, (_, i) => <div key={i}>{String(i + 1).padStart(2, '0')}</div>)}</div>
              <div className="text-[#bec6d2]">
                <div><span className="text-[#b8c0c8]">import</span> numpy <span className="text-[#b8c0c8]">as</span> np</div>
                <div>&nbsp;</div>
                <div><span className="text-[#7f8794]"># Compute the end-effector pose</span></div>
                <div><span className="text-[#b8c0c8]">def</span> <span className="text-[#d5dbe0]">forward_kinematics</span>(l1, l2, theta1, theta2):</div>
                <div className="pl-4">x = l1 * np.cos(theta1)</div><div className="pl-4">+ l2 * np.cos(theta1 + theta2)</div>
                <div className="pl-4">y = l1 * np.sin(theta1)</div><div className="pl-4">+ l2 * np.sin(theta1 + theta2)</div>
                <div className="pl-4"><span className="text-[#b8c0c8]">return</span> (x, y)</div>
                <div>&nbsp;</div><div className="text-lime">● All tests passed</div>
              </div>
            </div>
            <div className="flex items-center justify-between border-t border-line p-3"><span className="text-[10px] mono text-muted">RUN 04 / 04   ·   PUBLIC CASES</span><span className="text-[10px] mono text-lime">t = 0.02 s</span></div>
            <div className="flex items-center justify-between border-t border-line px-4 py-2 text-[9px] mono text-[#77818b]"><span>SE(2) · PLANAR ARM</span><span>θ₁ = 0.00   θ₂ = 1.57</span><span>TCP [1.0, 1.0]</span></div>
          </Card>
          <div className="pointer-events-none absolute -right-7 top-16 hidden h-36 w-36 text-[#9ba5ae]/70 md:block" aria-hidden="true"><svg viewBox="0 0 144 144" fill="none"><path d="M72 72 105 39 126 60" stroke="currentColor" strokeWidth="1.2"/><circle cx="72" cy="72" r="4" stroke="currentColor"/><circle cx="105" cy="39" r="3" stroke="currentColor"/><path d="M72 72v39m0-39-29 17m29-17h39" stroke="currentColor" strokeWidth=".8" strokeDasharray="3 3"/><path d="M53 88a22 22 0 0 1 11-18M87 57a18 18 0 0 1 13-7" stroke="currentColor"/><text x="45" y="119" fill="currentColor" fontSize="7" fontFamily="monospace">{`{B}`} FRAME</text><text x="107" y="35" fill="currentColor" fontSize="7" fontFamily="monospace">{`{T}`} TCP</text><path d="M24 24h18M24 24v18" stroke="currentColor" strokeWidth=".8"/><text x="25" y="20" fill="currentColor" fontSize="7" fontFamily="monospace">XYZ</text></svg></div>
        </div>
      </section>

      <div className="flex flex-wrap justify-around gap-5 border-y border-line py-6 text-[10px] mono uppercase tracking-[.12em] text-[#777e8a]"><span>Think in frames</span><span className="text-line">✳</span><span>Build intuition</span><span className="text-line">✳</span><span>Ship smarter robots</span><span className="text-line">✳</span><span>One problem at a time</span></div>

      <section id="topics" className="py-20">
        <div className="mb-8 flex items-end justify-between"><div><div className="mb-2 text-[10px] mono uppercase tracking-[.15em] text-lime">Your robotics toolkit</div><h2 className="text-2xl font-semibold">One platform. Every layer of robotics.</h2><p className="mt-2 text-[12px] text-muted">Progress from first principles to production-ready thinking.</p></div><Link href="/challenges" className="hidden text-[11px] text-muted hover:text-white sm:block">All topics <ArrowRight className="ml-1 inline" size={13} /></Link></div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{categories.map((category, index) => {const Icon=topicIcons[index%topicIcons.length];const count=challenges.filter((challenge)=>challenge.category===category).length;return <Link href={`/challenges?category=${encodeURIComponent(category)}`} key={category} className="group rounded-xl border border-line bg-panel p-4 transition hover:border-[#4a5360]"><div className="flex justify-between"><div className="grid h-8 w-8 place-items-center rounded-lg bg-white/[.04] text-[#aab2bf] group-hover:text-lime"><Icon size={16}/></div><span className="text-[9px] mono text-[#626a76]">{String(index+1).padStart(2,'0')}</span></div><div className="mt-4 text-[12px] font-medium">{category}</div><div className="mt-1 text-[10px] text-muted">{count} challenges <ArrowRight className="ml-1 inline opacity-0 group-hover:opacity-100" size={11}/></div></Link>})}</div>
      </section>

      <section id="challenges" className="pb-20">
        <div className="mb-5 flex items-end justify-between"><div><div className="mb-2 text-[10px] mono uppercase tracking-[.15em] text-lime">Get your hands dirty</div><h2 className="text-2xl font-semibold">Start with a challenge</h2></div><Link href="/challenges" className="text-[11px] text-muted hover:text-white">Browse all <ArrowRight className="ml-1 inline" size={13}/></Link></div>
        <div className="grid gap-3 md:grid-cols-3">{challenges.slice(0,3).map((challenge)=><Link href={`/challenges/${challenge.id}`} key={challenge.id}><Card className="h-full p-5 transition hover:border-[#48515f]"><div className="flex justify-between"><Badge tone={challenge.difficulty.toLowerCase() as 'easy'|'medium'|'hard'}>{challenge.difficulty}</Badge><span className="text-[10px] mono text-muted">+{challenge.xp} XP</span></div><h3 className="mt-4 text-[14px] font-semibold">{challenge.title}</h3><p className="mt-2 min-h-10 text-[11px] leading-5 text-muted">{challenge.summary}</p><div className="mt-4 flex justify-between border-t border-line pt-3 text-[10px] text-[#7d8491]"><span>{challenge.category}</span><span>Demo · {challenge.acceptance}% acceptance</span></div></Card></Link>)}</div>
      </section>

      <section className="mb-20 grid items-center gap-6 border-y border-line py-8 md:grid-cols-[1fr_auto] md:py-10"><div><div className="mb-2 text-[10px] mono uppercase tracking-[.15em] text-lime">Catalog telemetry</div><h2 className="text-xl font-semibold">A practical library for robotics engineering.</h2><p className="mt-2 text-[12px] text-muted">Counts reflect the current challenge catalog.</p></div><div className="mt-2 flex gap-8 md:mt-0"><div><div className="text-[24px] font-semibold mono">{challenges.length}</div><div className="mt-1 text-[9px] mono uppercase text-muted">Problems</div></div><div><div className="text-[24px] font-semibold mono">{categories.length}</div><div className="mt-1 text-[9px] mono uppercase text-muted">Topic areas</div></div><div><div className="text-[24px] font-semibold mono">{activeTracks}</div><div className="mt-1 text-[9px] mono uppercase text-muted">Active tracks</div></div></div></section>
      <footer className="flex flex-wrap justify-between gap-4 border-t border-line py-7 text-[10px] text-muted"><span>© 2026 RoboCode · Acceptance figures are demo estimates.</span><div className="flex gap-5"><Link href="/challenges">Challenges</Link><Link href="/auth">Account</Link><Link href="/dashboard">Dashboard</Link></div></footer>
    </div>
  </div>;
}
