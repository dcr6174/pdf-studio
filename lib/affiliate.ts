// Keep this module free of imports: checks/verify-affiliate-slot.mjs runs it
// directly in Node, and the paid-placement decision is small enough to stand alone.
export const AFFILIATE_NAME = 'Wondershare PDFelement';
export const AFFILIATE_CTA = 'View plans';
export const AFFILIATE_DISCLOSURE = 'Paid link: PDF Studio earns a commission if you subscribe.';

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
