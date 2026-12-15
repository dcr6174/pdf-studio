import {cacheablePublicRequest} from './public-page-cache';

// Keep the public document and all its hashed client dependencies in one
// deployment. Never forward incoming headers or query strings to static assets.
export async function publicSnapshot(request:Request, assets?:Pick<Fetcher,'fetch'>) {
  if (!assets || !cacheablePublicRequest(request)) return;
  const url=new URL(request.url);
  if (url.pathname==='/' || url.hostname==='www.pdf-studio.in' || url.hostname.endsWith('.workers.dev')) return;
  const path=url.pathname;
  url.pathname='/_pages'+path+'.bin';
  try {
    const asset=await assets.fetch(url.toString());
    if (asset.status!==200 || !asset.body || asset.headers.has('set-cookie') ||
        !asset.headers.get('content-type')?.startsWith('application/octet-stream')) return;
    return new Response(asset.body,{headers:{
      'Content-Type':'text/html; charset=utf-8',
      'X-Edge-Cache':'SNAPSHOT',
      'Cache-Control':'public, max-age=0, s-maxage=60',
      'Link':'</fonts/Outfit-Bold-subset.woff>; rel=preload; as="font"; crossorigin="anonymous"; type="font/woff"',
      'Vary':'RSC, Next-Router-State-Tree, Next-Router-Prefetch, Next-Router-Segment-Prefetch, Next-Url, X-Vinext-Interception-Context, X-Vinext-Mounted-Slots, X-Vinext-Rsc-Render-Mode',
    }});
  } catch {
    // Local development, an asset miss or an unavailable binding falls through
    // to the existing cache and live renderer.
  }
}
