import {SiteFrame} from '@/components/site-frame';
import Link from '@/components/browser-link';
import {pageMeta} from '@/lib/page-meta';
import {videoTools} from '@/lib/video-tools';
import {audioTools} from '@/lib/audio-tools';
import {FileAudio,Film,LockKeyhole} from 'lucide-react';
import '@/components/audio-studio.css';
import '@/components/video-studio.css';
export const metadata=pageMeta('/media','Media Studio — free local audio and video tools','Edit PCM WAV audio, inspect videos, extract PNG frames and create GIFs locally.');
export default function MediaStudio(){return <SiteFrame><main className="audio-page"><header className="audio-heading"><div><p className="audio-eyebrow">PDF STUDIO / MEDIA STUDIO</p><h1>Make media your own.</h1><p>{audioTools.length+videoTools.length} focused media tools. Inspect, edit and export media in your browser.</p></div><span className="audio-local"><LockKeyhole size={16} aria-hidden="true"/> No uploads</span></header><h2 className="media-section-title">Video & GIF</h2><div className="audio-directory">{videoTools.map(t=><Link className="audio-card" href={'/media/'+t.slug} key={t.slug}><Film size={22} aria-hidden="true"/><h2>{t.title}</h2><p>{t.description}</p></Link>)}</div><h2 className="media-section-title">Audio tools</h2><div className="audio-directory">{audioTools.map(t=><Link className="audio-card" href={'/media/'+t.slug} key={t.slug}><FileAudio size={22} aria-hidden="true"/><h2>{t.title}</h2><p>{t.description}</p></Link>)}</div><p className="audio-footnote">Most audio tools use PCM16 WAV. Join Audio and Waveform Viewer accept browser-supported mono and stereo files. Video supports browser-decodable files up to 64 MiB. GIF exports are silent. No external conversion service.</p></main></SiteFrame>;}
