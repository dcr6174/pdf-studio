/**
 * If the page's JavaScript never starts (a blocked or stale script file, an over-eager content blocker,
 * a Cloudflare setting), every button looks fine but does nothing. It also reloads once if a JS chunk
 * fails to load (stale tab after a new deploy), which otherwise leaves pages half-rendered. This tiny inline script waits a few
 * seconds and, only if the app has not marked itself ready, shows a plain message with a Refresh button.
 * The wait is generous (a slow first load takes 15-20s) and it never fires while the document is still
 * loading its own resources, so a slow connection is not told to check itself.
 * components/startup-ready.tsx sets data-ready on <html> as soon as React is running.
 *
 * A page that did start (data-ready) is never reloaded on its own: the files someone opened live in memory,
 * and a reload would throw them away mid-task. A chunk error there instead offers a Refresh, and the reload
 * that follows is the one the workspace records, so components/reload-notice.tsx names what closed.
 */
export const STARTUP_GUARD_MS=20000;
const BANNER_CSS='position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:2147483000;max-width:560px;margin:0 auto;padding:14px 16px;border-radius:14px;background:#17142E;color:#fff;font:15px/1.5 system-ui,sans-serif';
const BUTTON_CSS='margin-top:10px;min-height:44px;padding:0 18px;border:0;border-radius:10px;background:#fff;color:#17142E;font:600 15px system-ui,sans-serif;cursor:pointer';
export const startupGuardScript=`(function(){
 var BANNER=${JSON.stringify(BANNER_CSS)},BUTTON=${JSON.stringify(BUTTON_CSS)};
 function box(id){var d=document.createElement('div');d.id=id;d.setAttribute('role','alert');d.style.cssText=BANNER;return d}
 function show(){
  if(document.documentElement.dataset.ready||document.getElementById('startup-guard'))return;
  /* A document still fetching its own resources is slow, not broken, and the visitor's connection is
     not the thing to blame. Wait again; only a document that has finished loading and still has no app
     behind it is a real failure. */
  if(document.readyState!=='complete'){arm();return}
  var d=box('startup-guard');
  d.innerHTML='<b>This page did not finish loading.</b><br>Refresh to try again.<br><button type="button" style="'+BUTTON+'">Refresh</button>';
  d.querySelector('button').onclick=function(){location.reload()};document.body.appendChild(d);
 }
 function openFiles(){
  try{
   var raw=sessionStorage.getItem('pdf-studio-open-files');if(!raw)return '';
   var kept=JSON.parse(raw)||{},names=(kept.names||[]).filter(Boolean);
   if(!names.length)return '';
   return names.slice(0,2).join(', ')+(names.length>2?' and '+(names.length-2)+' more':'');
  }catch(e){return ''}
 }
 function stale(){
  if(document.getElementById('startup-stale'))return;
  var d=box('startup-stale'),open=openFiles(),line;
  d.innerHTML='<b>This page is out of date.</b><br>A newer version of PDF Studio was published while this tab was open, so part of the page could not load.<br><span data-stale-open></span><br><button type="button" style="'+BUTTON+'">Refresh</button>';
  line=d.querySelector('[data-stale-open]');
  if(line)line.textContent=open?'Refreshing closes '+open+'. It stays on your device, so add it again after the refresh.':'Refresh to load the new version.';
  d.querySelector('button').onclick=function(){location.reload()};document.body.appendChild(d);
 }
 function reloadOnce(){
  if(document.documentElement.dataset.ready)return;
  try{if(sessionStorage.getItem('ps-chunk-reload'))return;sessionStorage.setItem('ps-chunk-reload','1');location.reload()}catch{}
 }
 function chunkFailed(){
  if(document.documentElement.dataset.ready){stale();return}
  reloadOnce();
 }
 if(typeof window!=='undefined'){
  window.addEventListener('error',function(e){
   var t=e&&e.target;
   if(t&&t.tagName==='SCRIPT'&&t.src&&t.src.indexOf('/_next/static/')!==-1){chunkFailed();return}
   if(/ChunkLoadError|Loading chunk|dynamically imported module/i.test(String((e&&e.message)||'')))chunkFailed();
  },true);
  window.addEventListener('unhandledrejection',function(e){var r=e.reason;if(/ChunkLoadError|Loading chunk|dynamically imported module/i.test(String(r&&r.message||r||'')))chunkFailed()});
 }
 function arm(){setTimeout(show,${STARTUP_GUARD_MS})}
 if(document.readyState!=='loading')arm();else document.addEventListener('DOMContentLoaded',arm);
})();`;
