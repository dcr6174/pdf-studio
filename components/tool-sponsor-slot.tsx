// Deliberately not a client component and free of stylesheet imports: the tool
// pages that carry it must not pull the homepage sponsor CSS or an extra chunk
// while the tracking URL is empty.
import {AFFILIATE_COUPON, AFFILIATE_URL} from '@/lib/advertising';
import {affiliateSlot} from '@/lib/affiliate';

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
