'use client';
import {ArrowRight, ArrowUpRight, Megaphone} from 'lucide-react';
import Image from './browser-image';
import {partnersMailtoLink} from '@/lib/contact';
import {AFFILIATE_COUPON, AFFILIATE_HOME_ROW, AFFILIATE_URL} from '@/lib/advertising';
import {affiliateSlot, homeAffiliateSlot} from '@/lib/affiliate';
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

/**
 * The same paid placement on a tool page, which has no sponsor panel of its own.
 * Nothing renders while the tracking URL is empty: no element, no wrapper and no
 * stylesheet, so the tool pages are unchanged until the link goes live.
 */
export function ToolSponsorSlot() {
  const slot = affiliateSlot(AFFILIATE_URL, AFFILIATE_COUPON);
  if (!slot) return null;
  return <aside aria-label="Sponsored" style={{display:'flex',flexWrap:'wrap',alignItems:'center',gap:'.35rem .75rem',margin:'1.5rem auto',padding:'.75rem 1rem',maxWidth:'64rem',border:'1px solid var(--border, #e4e4e7)',borderRadius:'.75rem',background:'var(--card, #fff)',fontSize:'.9rem'}}>
    <a href={slot.href} target="_blank" rel="sponsored noopener noreferrer" style={{display:'inline-flex',alignItems:'baseline',gap:'.5rem',textDecoration:'none'}}>
      <strong style={{fontWeight:600}}>{slot.name}</strong>
      <span style={{textDecoration:'underline'}}>{slot.cta}</span>
    </a>
    {slot.coupon && <p style={{margin:0,fontSize:'.85rem'}}>Code: <b>{slot.coupon}</b></p>}
    <p style={{margin:0,flexBasis:'100%',fontSize:'.75rem',color:'var(--muted-foreground, #52525b)'}}>{slot.disclosure}</p>
  </aside>;
}
