import {imageTools} from './image-tools';
// Change true to false, commit and redeploy to remove ads everywhere.
export const ADS_ENABLED = true;
export const AD_CLIENT = 'ca-pub-1116637142188934';
export const AD_SLOT = '7345764201';
export function isAdvertisingPage(path:string){
 if(path==='/')return false; // The homepage owns its top-only sponsorship panel.
 if(imageTools.some(tool=>path.replace(/\/$/,'')==='/lab/'+tool.slug))return false;
 return !/^\/(?:analytics|api|privacy|terms|read|convert)(?:\/|$)/.test(path);
}

// Wondershare PDFelement affiliate placement. The URL is Awin's own click URL for
// PDF Studio's publisher account (3189931) pointing at Wondershare's PDFelement
// site (merchant 88453): the store page plus the campaign's tracking parameters.
// The click goes through Awin's cread.php, which issues the click id and the
// commission attribution before redirecting to the store page. An empty URL
// renders nothing at all, which is how the placement stays dark.
export const AFFILIATE_URL = 'https://www.awin1.com/cread.php?awinmid=88453&awinaffid=3189931&ued=https%3A%2F%2Fpdf.wondershare.com%2Fstore%2Fwindows-individuals.html%3Futm_source%3Dawin%26utm_medium%3Daffiliate%26utm_campaign%3DPDFStudio_sale%26utm_content%3Dlink_26267182_2026-12-21';
// Wondershare PDFelement on Wondershare's own site. A plain product link: no
// tracking parameters, no publisher id, no commission. The homepage keeps its own
// sold placement and never reads this.
export const PRODUCT_URL = 'https://pdf.wondershare.com/';
export const AFFILIATE_COUPON = 'SAFPDFSTUDIO';
/** The reader offer that rides with the coupon, shown beside the code. */
export const AFFILIATE_COUPON_NOTE = '10% off, valid to 18 March 2027';
/** The homepage panel already shows a sold sponsor, so its affiliate row waits for a decision. */
export const AFFILIATE_HOME_ROW = false;
/** Tool slugs that carry the sponsor slot. Placement is a config change, not a code change. */
export const AFFILIATE_TOOL_SLUGS: string[] = ['merge-pdf', 'compress-pdf', 'add-text-and-images'];
