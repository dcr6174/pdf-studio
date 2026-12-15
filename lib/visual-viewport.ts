/* On-screen keyboards shrink the visual viewport without shrinking the layout one.
   Publishing its height and offset lets sheets size themselves instead of being pushed
   around by the browser, on phones and on short desktop windows alike. */
export function installVisualViewport(){
 if(typeof window==='undefined')return ()=>{};
 const root=document.documentElement;
 const apply=()=>{
  const view=window.visualViewport;
  const height=view?view.height:window.innerHeight;
  const top=view?view.offsetTop:0;
  root.style.setProperty('--app-vv-h',Math.round(height)+'px');
  root.style.setProperty('--app-vv-top',Math.round(top)+'px');
 };
 apply();
 const view=window.visualViewport;
 view?.addEventListener('resize',apply);
 view?.addEventListener('scroll',apply);
 window.addEventListener('resize',apply);
 window.addEventListener('orientationchange',apply);
 return ()=>{
  view?.removeEventListener('resize',apply);
  view?.removeEventListener('scroll',apply);
  window.removeEventListener('resize',apply);
  window.removeEventListener('orientationchange',apply);
  root.style.removeProperty('--app-vv-h');
  root.style.removeProperty('--app-vv-top');
 };
}
