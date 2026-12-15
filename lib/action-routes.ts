// Tool family detail routes are workspaces. Hubs, guides and comparisons are
// content. Redirect aliases inherit the footer at their canonical destination.
const toolFamilies=new Set(['tools','utilities','lab','media','planning','business','archives']);
const categoryHubs=new Set(['/lab/image-studio','/lab/creative-studio']);
const rootWorkspaces=new Set(['/convert','/read']);
export function isActionRoute(pathname:string):boolean{
 const path=pathname.split(/[?#]/,1)[0].replace(/\/+$/,'')||'/';
 if(rootWorkspaces.has(path))return true;
 if(categoryHubs.has(path))return false;
 const segments=path.split('/').filter(Boolean);
 return segments.length===2&&toolFamilies.has(segments[0])&&!/(^|-)guides$/.test(segments[1]);
}
