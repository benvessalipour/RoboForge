import { ProfileData } from '@/components/profile-data';

export default function Profile() {
  return <div className="mx-auto max-w-[1050px] p-6 md:p-10 fade-in"><div className="mb-2 text-[10px] mono uppercase tracking-[.15em] text-lime">Engineer profile</div><h1 className="mb-7 text-3xl font-semibold">Your progress</h1><ProfileData /></div>;
}
