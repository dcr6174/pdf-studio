// Keep this module free of imports: checks/verify-affiliate-slot.mjs runs it
// directly in Node, and the paid-placement decision is small enough to stand alone.
export const AFFILIATE_NAME = 'Wondershare PDFelement';
export const AFFILIATE_CTA = 'View plans';
export const AFFILIATE_DISCLOSURE = 'Paid link: PDF Studio earns a commission if you subscribe.';

export const PRODUCT_NAME = 'Wondershare PDFelement';
export const PRODUCT_CTA = 'Open PDFelement';
export const PRODUCT_NOTE = "Wondershare's own site.";

export type ProductLink = { href: string; name: string; cta: string; note: string };

/**
 * A plain link to the product on the maker's own site. It carries no tracking
 * parameters and pays us nothing, so it needs no disclosure; the note just says
 * where the link goes.
 */
export function productLink(url: string): ProductLink | null {
  const href = url.trim();
  if (!href) return null;
  return { href, name: PRODUCT_NAME, cta: PRODUCT_CTA, note: PRODUCT_NOTE };
}

export type AffiliateSlot = {
  href: string;
  name: string;
  coupon: string;
  cta: string;
  disclosure: string;
};

/**
 * The sponsor slot exists only when the tracking URL is set. Everything that
 * renders it asks this first, so an empty URL means no element, no wrapper and
 * no empty space on the page.
 */
export function affiliateSlot(url: string, coupon: string): AffiliateSlot | null {
  const href = url.trim();
  if (!href) return null;
  return {
    href,
    name: AFFILIATE_NAME,
    coupon: coupon.trim(),
    cta: AFFILIATE_CTA,
    disclosure: AFFILIATE_DISCLOSURE,
  };
}

/**
 * The homepage panel already carries a sold sponsor. Its affiliate row stays off
 * until someone decides the two can sit together, and that decision is one config
 * line (AFFILIATE_HOME_ROW) rather than a code change.
 */
export function homeAffiliateSlot(url: string, coupon: string, enabled: boolean): AffiliateSlot | null {
  if (!enabled) return null;
  return affiliateSlot(url, coupon);
}
