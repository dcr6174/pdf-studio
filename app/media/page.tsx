import {SiteFrame} from '@/components/site-frame';
import Link from '@/components/browser-link';
import {pageMeta} from '@/lib/page-meta';
import {audioTools} from '@/lib/audio-tools';
import {FileAudio,LockKeyhole} from 'lucide-react';
import '@/components/audio-studio.css';
export const metadata=pageMeta('/media','Media Studio — free local WAV audio tools','Trim, reverse, normalize and edit PCM WAV audio without uploading files.');
export default function MediaStudio(){return <SiteFrame><main className="audio-page"><header className="audio-heading"><div><p className="audio-eyebrow">PDF STUDIO / MEDIA STUDIO</p><h1>Make audio your own.</h1><p>{audioTools.length} focused WAV audio tools. Preview the original and save an edited copy.</p></div><span className="audio-local"><LockKeyhole size={16} aria-hidden="true"/> No uploads</span></header><div className="audio-directory">{audioTools.map(t=><Link className="audio-card" href={'/media/'+t.slug} key={t.slug}><FileAudio size={22} aria-hidden="true"/><h2>{t.title}</h2><p>{t.description}</p></Link>)}</div><p className="audio-footnote">Supports uncompressed 16-bit PCM WAV, mono or stereo, up to 32 MiB. No external conversion service.</p></main></SiteFrame>;}
