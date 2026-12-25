'use client';
import {ArrowRight, ArrowUpRight, Megaphone} from 'lucide-react';
import Image from './browser-image';
import {partnersMailtoLink} from '@/lib/contact';
import {AFFILIATE_COUPON, AFFILIATE_HOME_ROW, AFFILIATE_URL} from '@/lib/advertising';
import {homeAffiliateSlot} from '@/lib/affiliate';
import {ToolSponsorPanel} from './tool-sponsor-panel';
import './sponsor-slots.css';
import './sponsor-panel.css';

/** The in-page promotion stays in the document flow and has no dismiss action. */
export function HomePromotion() {
  // The paid affiliate placement joins this panel only once its tracking URL is
  // set, so the panel is unchanged while the config is empty.
  const affiliate = homeAffiliateSlot(AFFILIATE_URL, AFFILIATE_COUPON, AFFILIATE_HOME_ROW);
  return <aside className="home-promotion" aria-label="Homepage sponsorship">
    <a className="sponsor-stripe sponsor-stripe--speakflew" data-sponsor-slot="2" href="https://speakflew.com/" target="_blank" rel="sponsored noopener noreferrer">
      <Image src="/brand/speakflew-mark-v1.svg" width={30} height={30} alt="" aria-hidden="true"/>
      <strong className="sponsor-stripe-name">SpeakFlew</strong>
      <span className="sponsor-stripe-tail">
        <span className="sponsor-stripe-tag">Find a speaking partner.</span>
        <span className="sponsor-stripe-art" aria-hidden="true"/>
      </span>
      <span className="sponsor-stripe-arrow"><ArrowRight size={15} aria-hidden="true"/></span>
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
