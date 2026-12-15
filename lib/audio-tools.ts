export type AudioField={id:string;label:string;min:number;max:number;step:number;initial:number};
export type AudioTool={slug:string;title:string;description:string;fields:AudioField[];analysis?:true};
const field=(id:string,label:string,min:number,max:number,step:number,initial:number):AudioField=>({id,label,min,max,step,initial});
export const audioTools:AudioTool[]=[
 {slug:"wav-quiet-audit",title:"WAV Pause Finder",description:"Find internal quiet passages in a mono or stereo WAV. Set a threshold and minimum duration, then export exact frame ranges.",fields:[],analysis:true},
 {slug:"wav-stereo-audit",title:"WAV Stereo & Mono Check",description:"Compare left and right correlation and the level of an averaged mono fold-down. Export a local JSON report.",fields:[],analysis:true},
 {slug:"wav-peak-audit",title:"WAV Peak & Clipping Audit",description:"Check WAV channels for sample peak, RMS and digital rail runs, with a local JSON report.",fields:[],analysis:true},
 {slug:"audio-tempo",title:"Change Audio Tempo",description:"Adjust audio tempo or transpose pitch without changing duration. Open WAV or browser-supported MP3, M4A and Ogg/Opus, then download a WAV locally.",fields:[]},
 {slug:"audio-inspector",title:"Audio Inspector",description:"Inspect WAV and MP3 format, sample rate, channels and text tags, plus PCM16 peak, clipping, stereo correlation, DC bias and sample bit-use checks on your device. Export a JSON report.",fields:[]},
 {slug:"audio-waveform",title:"Audio Waveform Viewer",description:"Inspect mono or stereo audio over time and export a waveform image as PNG.",fields:[]},
 {slug:"audio-joiner",title:"Join audio clips",description:"Reorder audio clips, insert silence or crossfade, then save a single WAV on your device.",fields:[]},
 {slug:'wav-spectrogram',title:'WAV spectrogram',description:'See how frequencies change through a WAV recording and save a labeled PNG.',fields:[],analysis:true},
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
 {slug:'wav-cut-section',title:'Remove WAV section',description:'Delete the selected time interval and join the remaining audio.',fields:[field('start','Cut start (seconds)',0,3600,.01,.5),field('end','Cut end (seconds)',.01,3600,.01,1)]},
 {slug:'wav-repeat',title:'Repeat WAV audio',description:'Loop the complete audio a specified number of times.',fields:[field('count','Number of copies',1,20,1,2)]},
 {slug:'wav-swap-channels',title:'Swap stereo channels',description:'Exchange left and right channels of a stereo WAV.',fields:[]},
 {slug:'wav-stereo-balance',title:'Adjust stereo balance',description:'Attenuate either stereo channel without boosting the other.',fields:[field('balance','Balance (−100 left to +100 right)',-100,100,1,-30)]},
 {slug:'wav-polarity',title:'Invert WAV polarity',description:'Invert the waveform polarity of every channel; not time reversal.',fields:[]},
 {slug:'wav-peak-limiter',title:'WAV hard peak limiter',description:'Hard-limit samples to a chosen peak ceiling. May introduce distortion.',fields:[field('ceiling','Peak ceiling (dBFS)',-60,0,.1,-6)]},
 {slug:'wav-dc-offset',title:'Remove WAV DC offset',description:'Subtract each channel’s mean sample value to center its waveform.',fields:[]},
 {slug:'wav-speed-pitch',title:'Change WAV playback speed',description:'Change the declared sample rate, adjusting both playback speed and pitch. No time-stretching.',fields:[field('speed','Playback speed multiplier',.5,2,.05,1.25)]},
 {slug:'wav-echo',title:'Add WAV echo',description:'Mix one delayed copy into the original audio and retain its echo tail.',fields:[field('delay','Delay (milliseconds)',10,2000,1,250),field('mix','Echo level (%)',0,100,1,30)]},
 {slug:'wav-low-pass',title:'WAV low-pass filter',description:'Apply a first-order low-pass filter to soften high frequencies.',fields:[field('frequency','Cutoff frequency (Hz)',20,20000,1,1000)]},
];
export function getAudioTool(slug:string){return audioTools.find(t=>t.slug===slug);}
export function defaultAudioValues(tool:AudioTool){return Object.fromEntries(tool.fields.map(f=>[f.id,String(f.initial)]));}
