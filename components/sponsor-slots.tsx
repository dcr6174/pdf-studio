'use client';
import {ArrowRight, ArrowUpRight, Megaphone, X} from 'lucide-react';
import {useState} from 'react';
import Image from './browser-image';
import {mailtoLink} from '@/lib/contact';
import './sponsor-slots.css';

// The homepage has eight bookable placements. Only show booked campaigns.
export function SponsorSlots() {
  const [dismissed, setDismissed] = useState(false);
  if (dismissed) return null;
  return <aside className="studio-sponsors" aria-label="Sponsored placement">
    <div className="sponsor-inner">
      <span className="sponsor-label">Ad</span>
      <a className="studio-sponsor-card sponsor-partner" data-sponsor-slot="1"
        href="https://speakflew.com/" target="_blank" rel="sponsored noopener noreferrer">
        <Image src="/brand/speakflew-mark-v1.svg" width={32} height={32} alt=""/>
        <span className="sponsor-brand"><strong>SpeakFlew</strong></span>
        <span className="sponsor-message">Practise <span>spoken </span>English<span> with AI</span></span>
        <svg aria-hidden="true" className="sponsor-wave" viewBox="0 0 108 36" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round">
          <path d="M4 17v2m10-8v14m10-18v22m10-16v10m10-7v4m10-13v22m10-25v28m10-20v12m10-15v18m10-13v8m10-5v2"/>
        </svg>
        <span className="sponsor-explore">Explore <ArrowUpRight size={16} aria-hidden="true"/></span>
      </a>
      <button className="sponsor-dismiss" type="button" aria-label="Dismiss sponsor" onClick={()=>{
        setDismissed(true);
        document.querySelector<HTMLElement>('.studio-wordmark a')?.focus({preventScroll:true});
      }}><X size={18} aria-hidden="true"/></button>
    </div>
  </aside>;
}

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
    <a className="sponsor-invite" href={mailtoLink('sponsorship')}>
      <Megaphone size={20} aria-hidden="true"/>
      <strong>Sponsor your product here</strong>
      <span>Reach 300K+ PDF Studio users.</span>
      <b>Get in touch <ArrowUpRight size={16} aria-hidden="true"/></b>
    </a>
  </aside>;
}
