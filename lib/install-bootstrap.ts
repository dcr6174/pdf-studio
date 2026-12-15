// The drawer is mounted on demand. Keep the browser's one-use event for this
// document, including when it arrives before the app hydrates or between routes.
export const installBootstrap = `(function(){
  if (window.__pdfStudioInstall) return;
  var state = window.__pdfStudioInstall = {prompt:null,busy:false,installed:false,revision:0};
  function update() {
    state.revision++;
    window.dispatchEvent(new Event('pdf-studio-install-changed'));
  }
  window.addEventListener('beforeinstallprompt',function(event){
    if (typeof event.prompt !== 'function') return;
    event.preventDefault();
    state.prompt = event;
    state.installed = false;
    update();
  });
  window.addEventListener('appinstalled',function(){
    state.prompt = null;
    state.installed = true;
    state.busy = false;
    update();
  });
})();`;
