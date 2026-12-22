// Restrict the cache to public route families, including nested guides. Static
// assets, .rsc requests, the XML sitemap and owner/API routes never match.
const publicPage = /^\/(?:$|(?:tools|lab|blog|guides|utilities|planning|media|business|export|archives)(?:\/[a-z0-9-]+)*|(?:zh-cn|zh-tw|hi|te)\/blog\/[a-z0-9-]+|(?:hi|te)\/(?:tools\/[a-z0-9-]+|read)|compare\/[a-z0-9-]+|read|convert|sitemap|help|about|privacy|terms|faq|contact|check-it-yourself|start-here)$/;
const bypassHeaders = [
 'cookie','authorization','range','rsc','next-action','next-url','next-router-state-tree',
 'next-router-prefetch','next-router-segment-prefetch','x-vinext-interception-context',
 'x-vinext-mounted-slots','x-vinext-rsc-render-mode',
];

export function cacheablePublicRequest(request:Request){
 const u=new URL(request.url);
 if(request.method!=='GET'||u.search||!publicPage.test(u.pathname)||bypassHeaders.some(h=>request.headers.has(h)))return false;
 // Plain crawlers commonly send */*. Do not treat a wildcard fallback on a
 // JSON or RSC request as a request for a cached HTML representation.
 const accept=request.headers.get('accept');
 if(accept===null)return true;
 const types=accept.toLowerCase().split(',').map(t=>t.trim());
 if(types.some(t=>/^text\/x-component(?:\s*;|$)/.test(t)))return false;
 const type=types.find(t=>/^text\/html(?:\s*;|$)/.test(t))??(types.length===1&&/^\*\/\*(?:\s*;|$)/.test(types[0])?types[0]:null);
 return !!type&&!/;\s*q\s*=\s*0(?:\.0*)?(?:\s*;|$)/.test(type);
}

export function storableHtml(response:Response){
 return response.status===200&&/^text\/html(?:\s*;|$)/i.test(response.headers.get('content-type')??'')
  &&!response.headers.has('set-cookie')&&!/no-store|private/i.test(response.headers.get('cache-control')??'');
}

export async function publicPageCache(request:Request,response:Response){
 if(!cacheablePublicRequest(request)||!storableHtml(response))return response;
 const headers=new Headers(response.headers);headers.set('Cache-Control','public, max-age=0, s-maxage=60');
 return new Response(response.body,{status:response.status,statusText:response.statusText,headers});
}
