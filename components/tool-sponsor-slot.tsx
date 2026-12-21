// Deliberately not a client component and free of stylesheet imports: the tool
// pages that carry it must not pull the homepage sponsor CSS or an extra chunk.
import type {CSSProperties} from 'react';
import {AFFILIATE_COUPON, AFFILIATE_COUPON_NOTE, AFFILIATE_URL, PRODUCT_URL} from '@/lib/advertising';
import {affiliateSlot, productLink} from '@/lib/affiliate';

const shell: CSSProperties = {display:'flex',flexWrap:'wrap',alignItems:'center',gap:'.35rem .75rem',margin:'1.5rem auto',padding:'.75rem 1rem',width:'calc(100% - 2rem)',maxWidth:'52.5rem',border:'1px solid var(--border, #e4e4e7)',borderRadius:'.75rem',background:'var(--card, #fff)',fontSize:'.9rem'};
const linkStyle: CSSProperties = {display:'inline-flex',alignItems:'baseline',gap:'.5rem',textDecoration:'none'};
const noteStyle: CSSProperties = {margin:0,flexBasis:'100%',fontSize:'.75rem',color:'var(--muted-foreground, #52525b)'};

/**
 * The placement under a tool page. While a tracking URL is configured it is the
 * paid link: marked sponsored, opened in a new tab, carrying the reader coupon
 * and a one-line disclosure. With no tracking URL it falls back to the plain
 * link to the product's own site, which earns nothing.
 */
export function ToolSponsorSlot() {
  const paid = affiliateSlot(AFFILIATE_URL, AFFILIATE_COUPON);
  if (paid) {
    return <aside aria-label="Sponsored" style={shell}>
      <a data-sponsor-slot="affiliate" href={paid.href} target="_blank" rel="sponsored noopener noreferrer" style={linkStyle}>
        <strong style={{fontWeight:600}}>{paid.name}</strong>
        <span style={{textDecoration:'underline'}}>{paid.cta}</span>
      </a>
      {paid.coupon && <span style={{display:'inline-flex',alignItems:'baseline',gap:'.4rem',flexWrap:'wrap'}}>
        <code style={{padding:'.05rem .35rem',border:'1px solid var(--border, #e4e4e7)',borderRadius:'.35rem',fontSize:'.78rem',letterSpacing:'.02em'}}>{paid.coupon}</code>
        <span style={{fontSize:'.8rem',color:'var(--muted-foreground, #52525b)'}}>{AFFILIATE_COUPON_NOTE}</span>
      </span>}
      <p style={noteStyle}>{paid.disclosure}</p>
    </aside>;
  }
  const link = productLink(PRODUCT_URL);
  if (!link) return null;
  return <aside aria-label="Related product" style={shell}>
    <a href={link.href} target="_blank" rel="noopener noreferrer" style={linkStyle}>
      <strong style={{fontWeight:600}}>{link.name}</strong>
      <span style={{textDecoration:'underline'}}>{link.cta}</span>
    </a>
    <p style={noteStyle}>{link.note}</p>
  </aside>;
}
