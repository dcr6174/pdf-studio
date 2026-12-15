export const FILE_VIEW_KEY = 'pdf-studio:file-view';

/** Runs before first paint so a saved list view never flashes the card grid. */
export const fileViewBootstrapScript = `(function(){try{var v=localStorage.getItem('${FILE_VIEW_KEY}');if(v==='list'||v==='cards'){document.documentElement.dataset.fileView=v;}}catch(e){}})();`;

export type FileView = 'cards' | 'list';
