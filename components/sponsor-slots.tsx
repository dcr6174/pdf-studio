'use client';
import {ArrowRight, ArrowUpRight, Megaphone} from 'lucide-react';
import Image from './browser-image';
import {partnersMailtoLink} from '@/lib/contact';
import './sponsor-slots.css';

/** The in-page promotion stays in the document flow and has no dismiss action. */
export function HomePromotion() {
  return <aside className="home-promotion" aria-label="Homepage sponsorship">
    <a className="speakflew-feature" data-sponsor-slot="2" href="https://speakflew.com/" target="_blank" rel="sponsored noopener noreferrer">
      <Image src="/brand/speakflew-mark-v1.svg" width={62} height={62} alt=""/>
      <span className="speakflew-copy">
        <small>Sponsored</small>
        <strong>SpeakFlew<span> – Practise English</span></strong>
        <span className="speakflew-description">Improve your speaking, grammar and fluency with AI.</span>
        <span className="speakflew-short">Practise English with AI</span>
      </span>
      <span className="speakflew-art" aria-hidden="true"/>
      <span className="speakflew-try">Try now <ArrowRight size={18} aria-hidden="true"/></span>
    </a>
    <a className="sponsor-invite" href={partnersMailtoLink()}>
      <Megaphone size={20} aria-hidden="true"/>
      <strong>Sponsor your product here</strong>
      <span>Reach 300K+ PDF Studio users.</span>
      <b>Get in touch <ArrowUpRight size={16} aria-hidden="true"/></b>
    </a>
  </aside>;
}
