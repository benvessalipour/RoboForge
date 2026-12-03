import { ReactNode } from 'react';

export function Badge({children,tone='default'}:{children:ReactNode;tone?:'default'|'easy'|'medium'|'hard'|'lime'}) {
  const toneClass = tone === 'default' ? 'text-[#aab2bb]' : tone === 'lime' ? 'text-[#eef1f4] border-[#76818b]/60 bg-white/[.04]' : 'text-[#c0c6cc]';
  return <span className={`inline-flex items-center border border-[#394149] px-2 py-1 text-[9px] mono uppercase tracking-[.08em] ${toneClass}`}>{children}</span>;
}
export function SectionHeading({eyebrow,title,children}:{eyebrow?:string;title:string;children?:ReactNode}) {
  return <div className="mb-5 flex items-end justify-between gap-4"><div>{eyebrow&&<div className="mb-2 text-[9px] text-[#9099a2] mono uppercase tracking-[.16em]">{eyebrow}</div>}<h2 className="text-[19px] font-semibold tracking-tight">{title}</h2></div>{children}</div>;
}
export function Card({children,className=''}:{children:ReactNode;className?:string}) {
  return <div className={`border border-line bg-panel ${className}`}>{children}</div>;
}
