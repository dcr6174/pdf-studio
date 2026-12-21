// A server component: the panel is static markup plus a stylesheet that ships
// with the pages that carry it. It reads the same config as the rest of the
// placement, so emptying AFFILIATE_URL turns the panel off without a code change.
import {ArrowRight} from 'lucide-react';
import Image from './browser-image';
import {AFFILIATE_COUPON, AFFILIATE_COUPON_NOTE, AFFILIATE_URL} from '@/lib/advertising';
import {affiliateSlot} from '@/lib/affiliate';
import './sponsor-panel.css';

/**
 * The paid Wondershare panel. Same card as the SpeakFlew feature on the homepage:
 * logo tile, "Sponsored" pill, product name, one line of copy, the coupon and a
 * button. The whole card is the tracked link, marked sponsored and opened in a
 * new tab, with the commission disclosure in small type.
 */
export function ToolSponsorPanel() {
  const paid = affiliateSlot(AFFILIATE_URL, AFFILIATE_COUPON);
  if (!paid) return null;
  return <aside className="tool-sponsor-panel" aria-label="Sponsored">
    <a className="wondershare-feature" data-sponsor-slot="affiliate" href={paid.href} target="_blank" rel="sponsored noopener noreferrer">
      <Image src="/brand/pdfelement-mark-v1.svg" width={62} height={62} alt="" aria-hidden="true"/>
      <span className="wondershare-copy">
        <small>Sponsored</small>
        <strong>Wondershare PDFelement</strong>
        <span className="wondershare-description">Edit, convert and sign PDFs. 10% off with {paid.coupon || 'our code'}.</span>
        <span className="wondershare-disclosure">{paid.disclosure}</span>
      </span>
      <span className="wondershare-actions">
        {paid.coupon && <span className="wondershare-coupon">
          <code>{paid.coupon}</code>
          <span>{AFFILIATE_COUPON_NOTE}</span>
        </span>}
        <span className="wondershare-try">Get PDFelement <ArrowRight size={18} aria-hidden="true"/></span>
      </span>
    </a>
  </aside>;
}
