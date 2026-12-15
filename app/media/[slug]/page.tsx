import {WavQuietAuditWorkspace} from '@/components/wav-quiet-audit-workspace';
import {WavStereoAuditWorkspace} from '@/components/wav-stereo-audit-workspace';
import {WavPeakAuditWorkspace} from '@/components/wav-peak-audit-workspace';
import {AudioTempoWorkspace} from '@/components/audio-tempo-workspace';
import {AudioInspectorWorkspace} from '@/components/audio-inspector-workspace';
import {SiteFrame} from '@/components/site-frame';
import {pageMeta} from '@/lib/page-meta';
import {audioTools,getAudioTool} from '@/lib/audio-tools';
import {ToolCheckPage} from '@/components/tool-check-page';
import {toolCheckPages} from '@/lib/tool-check-pages';
import {videoTools,getVideoTool} from '@/lib/video-tools';
import {VideoWorkspace} from '@/components/video-workspace';
import {SpectrogramWorkspace} from '@/components/spectrogram-workspace';
import {WaveformWorkspace} from '@/components/waveform-workspace';
import {AudioJoinWorkspace} from '@/components/audio-join-workspace';
import {AudioWorkspace} from '@/components/audio-workspace';
import {notFound} from 'next/navigation';
export function generateStaticParams(){return [...audioTools,...videoTools].map(t=>({slug:t.slug}));}
export async function generateMetadata({params}:{params:Promise<{slug:string}>}){const {slug}=await params;const t=getAudioTool(slug)??getVideoTool(slug);return t?pageMeta('/media/'+slug,t.title+' — free online',t.description):{};}
export default async function MediaTool({params}:{params:Promise<{slug:string}>}){const {slug}=await params;const video=getVideoTool(slug),audio=getAudioTool(slug);if(!video&&!audio)notFound();return <SiteFrame>{video?<VideoWorkspace slug={slug} key={slug}/>:slug==="wav-quiet-audit"?<WavQuietAuditWorkspace/>:slug==="wav-stereo-audit"?<WavStereoAuditWorkspace/>:slug==="wav-peak-audit"?<WavPeakAuditWorkspace/>:slug==="audio-tempo"?<AudioTempoWorkspace/>:slug==="audio-inspector"?<ToolCheckPage copy={toolCheckPages["audio-inspector"]}><AudioInspectorWorkspace/></ToolCheckPage>:slug==="audio-waveform"?<WaveformWorkspace/>:slug==="audio-joiner"?<AudioJoinWorkspace/>:audio?.analysis?<SpectrogramWorkspace/>:<AudioWorkspace slug={slug} key={slug}/>}</SiteFrame>;}
