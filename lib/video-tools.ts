/** Metadata-only registry, safe to import in SSR and sitemap generation. */
export type VideoField={id:string;label:string;min:number;max:number;step:number;initial:number;choices?:number[]};
export type VideoTool={slug:string;title:string;description:string;fields:VideoField[]};
const field=(id:string,label:string,min:number,max:number,step:number,initial:number):VideoField=>({id,label,min,max,step,initial});
const interval=[field('start','Start (seconds)',0,86400,.01,0),field('duration','Clip length (seconds)',.5,20,.01,1)];
export const videoTools:VideoTool[]=[
 {slug:'video-information',title:'Video information',description:'Inspect video duration, decoded dimensions and local file size without uploading.',fields:[]},
 {slug:'video-trim',title:'Trim video to a silent clip',description:'Save a short section of a browser-supported video as a silent WebM clip.',fields:[field('start','Start (seconds)',0,86400,.01,0),field('duration','Clip length (seconds)',.5,20,.01,1)]},
 {slug:'video-rotate',title:'Rotate video',description:'Turn a short clip by 90, 180 or 270 degrees clockwise. Exports a silent WebM on this device.',fields:[...interval,{...field('clockwise rotation','Clockwise rotation',90,270,90,90),choices:[90,180,270]}]},
 {slug:'video-crop',title:'Crop video',description:'Keep a smaller scene by removing selected pixels from its edges. Exports a silent short WebM on this device.',fields:[...interval,field('left','Left (pixels)',0,8190,1,0),field('top','Top (pixels)',0,8190,1,0),field('right','Right (pixels)',0,8190,1,0),field('bottom','Bottom (pixels)',0,8190,1,0)]},
 {slug:'video-resize',title:'Resize video',description:'Downsize a short clip to fit a longest-edge limit without upscaling. Exports a silent WebM on this device.',fields:[...interval,field('longest edge','Maximum edge (pixels)',32,1280,1,128)]},
 {slug:'video-frame-capture',title:'Extract video frame',description:'Save a still PNG image at a chosen playback position.',fields:[field('time','Time (seconds)',0,86400,.01,0)]},
 {slug:'video-contact-sheet',title:'Video contact sheet',description:'Sample frames across a video and arrange them on a labeled PNG sheet.',fields:[field('count','Number of frames',2,16,1,8),field('columns','Columns',1,4,1,4),field('width','Frame width (pixels)',100,480,10,240)]},
 {slug:'video-to-gif',title:'Video to GIF',description:'Create a short looping GIF from a video interval using adjustable frame rate and width.',fields:[field('start','Start (seconds)',0,86400,.01,0),field('duration','Clip duration (seconds)',.1,8,.1,2),field('fps','Frames per second',2,12,1,6),field('width','Maximum width (pixels)',64,480,8,320)]}
];
export const getVideoTool=(slug:string)=>videoTools.find(t=>t.slug===slug);
export const defaultVideoValues=(tool:VideoTool)=>Object.fromEntries(tool.fields.map(f=>[f.id,String(f.initial)]));

export function isVideoTransform(slug:string){return slug==='video-rotate'||slug==='video-crop'||slug==='video-resize';}
