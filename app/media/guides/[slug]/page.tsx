import {videoSpatialGuides} from '@/lib/video-spatial-guides';
import {getVideoTool} from '@/lib/video-tools';
import {quietAuditGuides} from '@/lib/wav-quiet-audit-guides';
import {stereoAuditGuides} from '@/lib/wav-stereo-audit-guides';
import {peakAuditGuides} from '@/lib/wav-peak-audit-guides';
import {audioTempoGuides} from '@/lib/audio-tempo-guides';
import {audioInspectorGuides} from '@/lib/audio-inspector-guides';
import Link from '@/components/browser-link';
import {SiteFrame} from '@/components/site-frame';
import {waveformGuides} from '@/lib/waveform-guides';
import {audioJoinGuides} from '@/lib/audio-join-guides';
import {pageMeta} from '@/lib/page-meta';
import {notFound} from 'next/navigation';
import '@/components/audio-studio.css';

const guides=[...audioJoinGuides,...waveformGuides,...audioInspectorGuides,...audioTempoGuides,...peakAuditGuides,...stereoAuditGuides,...quietAuditGuides,...videoSpatialGuides];
export function generateStaticParams() { return guides.map(g => ({slug:g.slug})); }
export async function generateMetadata({params}: {params: Promise<{slug:string}>}) {
  const {slug} = await params, guide = guides.find(g => g.slug === slug);
  return guide ? pageMeta('/media/guides/' + slug, guide.title, guide.intro) : {};
}
export default async function AudioJoinGuide({params}: {params: Promise<{slug:string}>}) {
  const {slug} = await params, guide = guides.find(g => g.slug === slug);
  if (!guide) notFound();
  if ('tool' in guide) {
    const tool=getVideoTool(guide.tool);
    if(!tool)notFound();
    const sibling=videoSpatialGuides.find(g=>g.tool===guide.tool&&g.slug!==slug);
    return <SiteFrame><main className="audio-page"><article className="audio-panel">
      <h1>{guide.title}</h1><p>{guide.intro}</p>
      <p><Link className="audio-back" href={'/media/'+tool.slug}>Open {tool.title}</Link></p>
      <p><a href={'/samples/video-spatial/'+guide.sample+'.webm'} download>Download worked video sample</a></p>
      <ol>{guide.steps.map(step=><li key={step}>{step}</li>)}</ol>
      <h2>Check the result</h2><p>{guide.note}</p>
      {sibling&&<p><Link href={'/media/guides/'+sibling.slug}>{sibling.title}</Link></p>}
    </article></main></SiteFrame>;
  }
  const isWaveform=waveformGuides.some(g=>g.slug===slug), isInspector=audioInspectorGuides.some(g=>g.slug===slug), isTempo=audioTempoGuides.some(g=>g.slug===slug), isAudit=peakAuditGuides.some(g=>g.slug===slug), isStereo=stereoAuditGuides.some(g=>g.slug===slug), isQuiet=quietAuditGuides.some(g=>g.slug===slug), pair=isQuiet?quietAuditGuides:isStereo?stereoAuditGuides:isAudit?peakAuditGuides:isTempo?audioTempoGuides:isInspector?audioInspectorGuides:isWaveform?waveformGuides:audioJoinGuides;
  return <SiteFrame><main className="audio-page"><Link className="audio-back" href={isQuiet?"/media/wav-quiet-audit":isStereo?"/media/wav-stereo-audit":isAudit?"/media/wav-peak-audit":isTempo?"/media/audio-tempo":isInspector?"/media/audio-inspector":isWaveform?"/media/audio-waveform":"/media/audio-joiner"}>{isQuiet?"Back to WAV Pause Finder":isStereo?"Back to WAV Stereo & Mono Check":isAudit?"Back to WAV Peak & Clipping Audit":isTempo?"Back to Change Audio Tempo":isInspector?"Back to Audio Inspector":isWaveform?"Back to Audio Waveform Viewer":"Back to Join audio clips"}</Link><article className="audio-panel"><h1>{guide.title}</h1><p>{guide.intro}</p><ol>{guide.steps.map(step => <li key={step}><p>{step}</p></li>)}</ol><h2>Check the result</h2><p>{guide.note}</p><h2>Another way to use the tool</h2>{pair.filter(g => g.slug !== slug).map(g => <p key={g.slug}><Link className="audio-back" href={'/media/guides/' + g.slug}>{g.title}</Link></p>)}</article></main></SiteFrame>;
}
