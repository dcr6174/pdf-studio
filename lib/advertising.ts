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

// Wondershare PDFelement affiliate placement. Both values stay empty until the
// tracking URL and coupon code arrive; while the URL is empty the sponsor slot
// renders nothing at all, so the pages that carry it are unchanged.
export const AFFILIATE_URL = '';
export const AFFILIATE_COUPON = '';
/** The homepage panel already shows a sold sponsor, so its affiliate row waits for a decision. */
export const AFFILIATE_HOME_ROW = false;
/** Tool slugs that carry the sponsor slot. Placement is a config change, not a code change. */
export const AFFILIATE_TOOL_SLUGS: string[] = ['merge-pdf', 'compress-pdf', 'add-text-and-images'];
