// Deliberately not a client component and free of stylesheet imports: the tool
// pages that carry it must not pull the homepage sponsor CSS or an extra chunk
// while the product URL is empty.
import {PRODUCT_URL} from '@/lib/advertising';
import {productLink} from '@/lib/affiliate';

/**
 * A plain product link on a tool page, on the maker's own site. No tracking
 * parameters, nothing marked sponsored, no payment claim. Empty URL renders
 * nothing: no element, no wrapper, no space.
 */
export function ToolSponsorSlot() {
  const link = productLink(PRODUCT_URL);
  if (!link) return null;
  return <aside aria-label="Related product" style={{display:'flex',flexWrap:'wrap',alignItems:'center',gap:'.35rem .75rem',margin:'1.5rem auto',padding:'.75rem 1rem',maxWidth:'64rem',border:'1px solid var(--border, #e4e4e7)',borderRadius:'.75rem',background:'var(--card, #fff)',fontSize:'.9rem'}}>
    <a href={link.href} target="_blank" rel="noopener noreferrer" style={{display:'inline-flex',alignItems:'baseline',gap:'.5rem',textDecoration:'none'}}>
      <strong style={{fontWeight:600}}>{link.name}</strong>
      <span style={{textDecoration:'underline'}}>{link.cta}</span>
    </a>
    <p style={{margin:0,flexBasis:'100%',fontSize:'.75rem',color:'var(--muted-foreground, #52525b)'}}>{link.note}</p>
  </aside>;
}
