/**
 * If the page's JavaScript never starts (a blocked or stale script file, an over-eager content blocker,
 * a Cloudflare setting), every button looks fine but does nothing. It also reloads once if a JS chunk
 * fails to load (stale tab after a new deploy), which otherwise leaves pages half-rendered. This tiny inline script waits a few
 * seconds and, only if the app has not marked itself ready, shows a plain message with a Refresh button.
 * components/startup-ready.tsx sets data-ready on <html> as soon as React is running.
 */
export const STARTUP_GUARD_MS=5000;
export const startupGuardScript=`(function(){
 function show(){
  if(document.documentElement.dataset.ready||document.getElementById('startup-guard'))return;
  var d=document.createElement('div');d.id='startup-guard';d.setAttribute('role','alert');
  d.style.cssText='position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:2147483000;max-width:560px;margin:0 auto;padding:14px 16px;border-radius:14px;background:#17142E;color:#fff;font:15px/1.5 system-ui,sans-serif';
  d.innerHTML='<b>This page did not finish loading.</b><br>Check your connection and refresh the page.<br><button type="button" style="margin-top:10px;min-height:44px;padding:0 18px;border:0;border-radius:10px;background:#fff;color:#17142E;font:600 15px system-ui,sans-serif;cursor:pointer">Refresh</button>';
  d.querySelector('button').onclick=function(){location.reload()};document.body.appendChild(d);
 }
 function reloadOnce(){
  if(document.documentElement.dataset.ready)return;
  try{if(sessionStorage.getItem('ps-chunk-reload'))return;sessionStorage.setItem('ps-chunk-reload','1');location.reload()}catch{}
 }
 if(typeof window!=='undefined'){
  window.addEventListener('error',function(e){var t=e.target;if(t&&t.tagName==='SCRIPT'&&t.src&&t.src.indexOf('/_next/static/')!==-1)reloadOnce()},true);
  window.addEventListener('unhandledrejection',function(e){var r=e.reason;if(/ChunkLoadError|Loading chunk|dynamically imported module/i.test(String(r&&r.message||r||'')))reloadOnce()});
 }
 function arm(){setTimeout(show,${STARTUP_GUARD_MS})}
 if(document.readyState!=='loading')arm();else document.addEventListener('DOMContentLoaded',arm);
})();`;
