import {ADS_ENABLED,isAdvertisingPage} from './advertising';
export function withSecurityHeaders(response:Response,path:string){
 const headers=new Headers(response.headers);
 const ads=ADS_ENABLED&&isAdvertisingPage(path)?' https://*.googlesyndication.com https://*.doubleclick.net https://*.googleadservices.com https://www.google.com https://*.adtrafficquality.google':'';
 headers.set('X-Content-Type-Options','nosniff');
 headers.set('Referrer-Policy','strict-origin-when-cross-origin');
 headers.set('Permissions-Policy','camera=(self), microphone=(), geolocation=(), payment=()');
 headers.set('Content-Security-Policy',"default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' https://static.cloudflareinsights.com https://www.googletagmanager.com https://www.dropbox.com https://apis.google.com https://accounts.google.com https://www.clarity.ms https://scripts.clarity.ms"+ads+"; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://www.googletagmanager.com https://*.clarity.ms https://c.bing.com"+ads+"; media-src 'self' blob:; font-src 'self' data: https://esm.sh; worker-src 'self' blob:; connect-src 'self' https://cdn.jsdelivr.net https://tessdata.projectnaptha.com https://cloudflareinsights.com https://www.google-analytics.com https://*.google-analytics.com https://www.google.com https://www.dropbox.com https://*.dropboxusercontent.com https://www.googleapis.com https://content.googleapis.com https://accounts.google.com https://*.clarity.ms https://c.clarity.ms"+ads+"; frame-src 'self' blob: https://www.googletagmanager.com https://www.dropbox.com https://docs.google.com https://accounts.google.com"+ads+"; form-action 'self'");
 if(/^\/(?:read|convert)\/?$/.test(path)){
  headers.set('Content-Security-Policy',"default-src 'self'; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; frame-src 'none'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; script-src-attr 'none'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data: blob:;"+(path.startsWith('/convert')?" media-src 'self' blob:;":"")+" worker-src 'self' blob:; connect-src 'self' blob:; form-action 'none'");
  headers.set('Referrer-Policy','no-referrer');
 }
 if(path.startsWith('/analytics')||path.startsWith('/api/analytics'))headers.set('X-Robots-Tag','noindex, nofollow');
 return new Response(response.body,{status:response.status,statusText:response.statusText,headers});
}
