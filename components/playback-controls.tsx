'use client';

import {type RefObject,useState,useEffect} from 'react';
import {Repeat,RotateCcw} from 'lucide-react';

type Player=RefObject<HTMLMediaElement|null>;
// Only change the preview element. The source and rendered media stay untouched.
function updatePreview(node:HTMLMediaElement,options:Partial<Pick<HTMLMediaElement,'loop'|'playbackRate'|'currentTime'>>){
 if(options.loop!==undefined)node.loop=options.loop;
 if(options.playbackRate!==undefined)node.playbackRate=options.playbackRate;
 if(options.currentTime!==undefined)node.currentTime=options.currentTime;
}
export function PlaybackControls({player,other,name}:{player:Player;other:Player;name:string}){
 const [loop,setLoop]=useState(false),[rate,setRate]=useState(1);
 useEffect(()=>{
  const media=player.current;
  if(!media)return;
  const sync=()=>setRate(media.playbackRate);
  const pauseOther=()=>other.current?.pause();
  updatePreview(media,{playbackRate:1,loop:false});
  media.addEventListener('ratechange',sync);media.addEventListener('play',pauseOther);
  return()=>{media.removeEventListener('ratechange',sync);media.removeEventListener('play',pauseOther);};
 },[player,other]);
 return <div className="media-preview-settings" role="group" aria-label={name+' preview controls'}>
  <label>Preview speed<select aria-label={name+' playback speed'} value={rate} onChange={event=>{
   if(player.current){updatePreview(player.current,{playbackRate:Number(event.target.value)});setRate(player.current.playbackRate);}
  }}>{[...new Set([.5,.75,1,1.25,1.5,2,rate])].map(speed=><option key={speed} value={speed}>{speed}×</option>)}</select></label>
  <button type="button" aria-label={name+' loop'} aria-pressed={loop} onClick={()=>{if(player.current){updatePreview(player.current,{loop:!loop});setLoop(!loop);}}}><Repeat size={16}/>Loop</button>
  <button type="button" title="Back to start" aria-label={name+' back to start'} onClick={()=>{if(player.current)updatePreview(player.current,{currentTime:0});}}><RotateCcw size={16}/></button>
 </div>;
}
