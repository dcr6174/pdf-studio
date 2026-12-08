import Link from '@/components/browser-link';
import {SiteFrame} from '@/components/site-frame';
import {audioJoinGuides} from '@/lib/audio-join-guides';
import {pageMeta} from '@/lib/page-meta';
import {notFound} from 'next/navigation';
import '@/components/audio-studio.css';

export function generateStaticParams() { return audioJoinGuides.map(g => ({slug:g.slug})); }
export async function generateMetadata({params}: {params: Promise<{slug:string}>}) {
  const {slug} = await params, guide = audioJoinGuides.find(g => g.slug === slug);
  return guide ? pageMeta('/media/guides/' + slug, guide.title, guide.intro) : {};
}
export default async function AudioJoinGuide({params}: {params: Promise<{slug:string}>}) {
  const {slug} = await params, guide = audioJoinGuides.find(g => g.slug === slug);
  if (!guide) notFound();
  return <SiteFrame><main className="audio-page"><Link className="audio-back" href="/media/audio-joiner">Back to Join audio clips</Link><article className="audio-panel"><h1>{guide.title}</h1><p>{guide.intro}</p><ol>{guide.steps.map(step => <li key={step}><p>{step}</p></li>)}</ol><h2>Check the result</h2><p>{guide.note}</p><h2>Another way to use the tool</h2>{audioJoinGuides.filter(g => g.slug !== slug).map(g => <p key={g.slug}><Link className="audio-back" href={'/media/guides/' + g.slug}>{g.title}</Link></p>)}</article></main></SiteFrame>;
}
