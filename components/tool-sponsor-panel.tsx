// A server component: the stripe is static markup plus a stylesheet that ships
// with the pages that carry it. It reads the same config as the rest of the
// placement, so emptying AFFILIATE_URL turns the stripe off without a code change.
import {ArrowRight} from 'lucide-react';
import Image from './browser-image';
import {AFFILIATE_COUPON, AFFILIATE_URL} from '@/lib/advertising';
import {affiliateSlot} from '@/lib/affiliate';
import './sponsor-panel.css';

/**
 * The paid Wondershare stripe: the same one-row stripe as the SpeakFlew sponsor,
 * logo, name, one line and a "Get" cue. The whole stripe is the tracked link,
 * marked sponsored in the markup and opened in a new tab; the disclosure lives
 * in the footer and the privacy page.
 */
export function ToolSponsorPanel() {
  const paid = affiliateSlot(AFFILIATE_URL, AFFILIATE_COUPON);
  if (!paid) return null;
  return <aside className="tool-sponsor-panel" aria-label="Sponsored">
    <a className="sponsor-stripe sponsor-stripe--wondershare" data-sponsor-slot="affiliate" href={paid.href} target="_blank" rel="sponsored noopener noreferrer">
      <Image src="/brand/wondershare-mark-v1.svg" width={30} height={30} alt="" aria-hidden="true"/>
      <strong className="sponsor-stripe-name">Wondershare PDFelement</strong>
      <span className="sponsor-stripe-copy">
        <span className="sponsor-stripe-tag">Creativity simplified</span>
        {paid.coupon && <span className="sponsor-stripe-code">10% off with code {paid.coupon}</span>}
      </span>
      <span className="sponsor-stripe-arrow"><ArrowRight size={15} aria-hidden="true"/></span>
    </a>
  </aside>;
}
