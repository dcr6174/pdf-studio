/* The tool layout a visitor chose last time is applied before the first paint,
   so nobody who picked the list sees a flash of cards on the way in. */
export const deskLayoutScript = "try{if(localStorage.getItem('pdf-studio-layout')==='list')document.documentElement.setAttribute('data-desk-layout','list')}catch(e){}";
