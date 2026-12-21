'use client';
import {ArrowRight, ArrowUpRight, Megaphone} from 'lucide-react';
import Image from './browser-image';
import {partnersMailtoLink} from '@/lib/contact';
import {AFFILIATE_COUPON, AFFILIATE_HOME_ROW, AFFILIATE_URL} from '@/lib/advertising';
import {homeAffiliateSlot} from '@/lib/affiliate';
import {ToolSponsorPanel} from './tool-sponsor-panel';
import './sponsor-slots.css';

/** The in-page promotion stays in the document flow and has no dismiss action. */
export function HomePromotion() {
  // The paid affiliate placement joins this panel only once its tracking URL is
  // set, so the panel is unchanged while the config is empty.
  const affiliate = homeAffiliateSlot(AFFILIATE_URL, AFFILIATE_COUPON, AFFILIATE_HOME_ROW);
  return <aside className="home-promotion" aria-label="Homepage sponsorship">
    <a className="speakflew-feature" data-sponsor-slot="2" href="https://speakflew.com/" target="_blank" rel="sponsored noopener noreferrer">
      <Image src="/brand/speakflew-mark-v1.svg" width={62} height={62} alt="" aria-hidden="true"/>
      <span className="speakflew-copy">
        <small>Sponsored</small>
        <strong>SpeakFlew<span> – Practise English</span></strong>
        <span className="speakflew-description">Find a speaking partner.</span>
        <span className="speakflew-short">Find a speaking partner.</span>
      </span>
      <span className="speakflew-art" aria-hidden="true"/>
      <span className="speakflew-try">Try now <ArrowRight size={18} aria-hidden="true"/></span>
    </a>
    <ToolSponsorPanel/>
    {affiliate && <a className="sponsor-affiliate" data-sponsor-slot="affiliate" href={affiliate.href} target="_blank" rel="sponsored noopener noreferrer">
      <strong>{affiliate.name}</strong>
      <span>{affiliate.cta}</span>
      {affiliate.coupon && <small>Code: {affiliate.coupon}</small>}
      <small className="sponsor-affiliate-disclosure">{affiliate.disclosure}</small>
    </a>}
    <a className="sponsor-invite" href={partnersMailtoLink()}>
      <Megaphone size={20} aria-hidden="true"/>
      <strong>Sponsor your product here</strong>
      <span>Reach 300K+ PDF Studio users.</span>
      <b>Get in touch <ArrowUpRight size={16} aria-hidden="true"/></b>
    </a>
  </aside>;
}
