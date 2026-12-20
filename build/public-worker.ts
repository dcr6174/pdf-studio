import {guideIds, languages, guideLocales, pathFor, toolLocales, toolKeys, toolPath} from '../lib/merge-guide/routes';
import {utilityRedirect} from '../lib/utility-redirect';
import {publicSnapshot} from '../lib/public-snapshot';
import {canonicalPublicRedirect} from '../lib/canonical-routes';
import {permanentlyRemovedResponse} from '../lib/permanently-removed';
import {withSecurityHeaders} from '../lib/security-headers';
import {publicPageCache} from '../lib/public-page-cache';
import {purgeAudience} from '../lib/audience';
import handler from 'vinext/server/fetch-handler';
import { publicOwnerBoundary } from '../lib/public-owner';
import { languagePreferenceRedirect } from '../lib/language-preference';
import {edgeCachedHtml} from '../lib/public-edge-cache';

// The root layout is English. Set the document language on just registered translated
// article and tool responses, including the HTML used to generate their static snapshots.
const guideLanguages=new Map(guideIds.flatMap(guide=>guideLocales(guide).filter(id=>id!=='en').map(id=>[pathFor(id,guide),languages[id].tag] as const)));
for (const tool of toolKeys) for (const locale of toolLocales) {
  if (locale !== 'en') guideLanguages.set(toolPath(locale,tool), languages[locale].tag);
}
function articleLanguage(response:Response,path:string){
  const lang=guideLanguages.get(path);
  if(!lang||response.status!==200||!response.headers.get('content-type')?.startsWith('text/html'))return response;
  return new HTMLRewriter().on('html',{element(el){el.setAttribute('lang',lang);}}).transform(response);
}

const publicWorker = {
  async fetch(request: Request, env: Cloudflare.Env, ctx: ExecutionContext) {
    const removed=permanentlyRemovedResponse(request);
    if(removed)return withSecurityHeaders(removed,new URL(request.url).pathname);
    const moved = utilityRedirect(request);
    if (moved) return withSecurityHeaders(moved, new URL(request.url).pathname);
    const canonical=canonicalPublicRedirect(request);
    if(canonical)return withSecurityHeaders(Response.redirect(canonical.toString(),308),canonical.pathname);
    const remembered=languagePreferenceRedirect(request);
    if(remembered)return withSecurityHeaders(remembered,new URL(request.url).pathname);
    const snapshot=await publicSnapshot(request,env.ASSETS);
    if(snapshot){
      const response=await publicOwnerBoundary(request,env,async()=>snapshot);
      return withSecurityHeaders(await publicPageCache(request,response),new URL(request.url).pathname);
    }
    return edgeCachedHtml(request,ctx,async()=>{
    const response=await publicOwnerBoundary(request, env, clean => handler.fetch(clean, env, ctx));
    if(response.status>=400&&response.headers.get('content-type')?.includes('text/html')){
      const headers=new Headers(response.headers);
      headers.set('X-Robots-Tag','noindex, follow');
      return withSecurityHeaders(new Response(response.body,{status:response.status,statusText:response.statusText,headers}),new URL(request.url).pathname);
    }
    const path=new URL(request.url).pathname;
    return withSecurityHeaders(await publicPageCache(request,articleLanguage(response,path)),path);
    });
  },
  async scheduled(_event: ScheduledEvent, env: Cloudflare.Env) {
    if (!env.DB) return;
    const cutoff = Date.now() - 48 * 60 * 60 * 1000;
    await env.DB.batch([
      env.DB.prepare('DELETE FROM analytics_events WHERE received_at < ?').bind(cutoff),
      env.DB.prepare('DELETE FROM analytics_visitors WHERE last_activity < ?').bind(cutoff),
    ]);
    await purgeAudience(env.DB);
  },
};

export default publicWorker;
