export type AudioField={id:string;label:string;min:number;max:number;step:number;initial:number};
export type AudioTool={slug:string;title:string;description:string;fields:AudioField[]};
const field=(id:string,label:string,min:number,max:number,step:number,initial:number):AudioField=>({id,label,min,max,step,initial});
export const audioTools:AudioTool[]=[
 {slug:'wav-trim',title:'Trim WAV audio',description:'Keep the interval between two times in seconds.',fields:[field('start','Start (seconds)',0,3600,.01,.25),field('end','End (seconds)',.01,3600,.01,1.75)]},
 {slug:'wav-reverse',title:'Reverse WAV audio',description:'Reverse audio frames without swapping stereo channels.',fields:[]},
 {slug:'wav-normalize',title:'Normalize WAV volume',description:'Scale peak amplitude to the chosen dBFS level.',fields:[field('target','Target peak (dBFS)',-60,0,.1,-1)]},
 {slug:'wav-gain',title:'Adjust WAV volume',description:'Apply gain in decibels; report clipped samples.',fields:[field('gain','Gain (dB)',-60,24,.1,3)]},
 {slug:'wav-fade-in',title:'WAV fade in',description:'Gradually increase volume at the beginning.',fields:[field('duration','Fade duration (seconds)',.001,3600,.01,.5)]},
 {slug:'wav-fade-out',title:'WAV fade out',description:'Gradually reduce volume at the end.',fields:[field('duration','Fade duration (seconds)',.001,3600,.01,.5)]},
 {slug:'wav-mono',title:'Stereo WAV to mono',description:'Average left and right channels into one mono channel.',fields:[]},
 {slug:'wav-extract-channel',title:'Extract WAV channel',description:'Save the selected stereo channel as mono audio.',fields:[field('channel','Channel (1 = left, 2 = right)',1,2,1,1)]},
 {slug:'wav-remove-edge-silence',title:'Trim WAV edge silence',description:'Remove quiet frames at the beginning and end using a peak threshold.',fields:[field('threshold','Silence threshold (dBFS)',-90,-1,1,-45)]},
 {slug:'wav-add-silence',title:'Add WAV silence',description:'Add silent padding before and after the original recording.',fields:[field('before','Before (seconds)',0,60,.01,.5),field('after','After (seconds)',0,60,.01,.5)]},
];
export function getAudioTool(slug:string){return audioTools.find(t=>t.slug===slug);}
export function defaultAudioValues(tool:AudioTool){return Object.fromEntries(tool.fields.map(f=>[f.id,String(f.initial)]));}
