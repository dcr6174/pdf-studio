import {type WavAudio} from './wav-audio.ts';
import {readWavCueTable} from './media-b29.ts';

function boundedAudio(audio:WavAudio){
 const {rate,channels,samples}=audio,frames=samples.length/channels;
 if(!Number.isInteger(rate)||rate<8000||rate>48000||![1,2].includes(channels)||!Number.isInteger(frames)||frames<1||frames>30*rate)
  throw Error('Use mono or stereo PCM16 WAV files at 8–48 kHz, up to 30 seconds each.');
 return frames;
}
function whole(value:string,label:string,max:number){
 if(!/^\d{1,5}$/.test(value)||Number(value)>max)throw Error(label+' must be a whole number from 0 to '+max+'.');
 return Number(value);
}
export function repeatRoomTone(source:WavAudio,donor:WavAudio,start:string,end:string,overlap:string){
 const count=boundedAudio(source),bed=boundedAudio(donor),{rate,channels}=source;
 if(donor.rate!==rate||donor.channels!==channels)throw Error('The base and room-tone WAV files must have matching sample rates and channel counts.');
 const a=whole(start,'Start in milliseconds',30000),b=whole(end,'End in milliseconds',30000);
 if(b<=a||b*rate>count*1000)throw Error('Choose a positive interval entirely inside the base WAV.');
 const first=Math.round(a*rate/1000),last=Math.round(b*rate/1000),length=last-first;
 const mix=Math.round(whole(overlap,'Loop crossfade in milliseconds',100)*rate/1000);
 if(length<=bed)throw Error('Choose an interval longer than the donor clip. For a single replacement, use WAV Punch-In.');
 if(mix*2>=bed)throw Error('Use a loop crossfade shorter than half the donor clip.');
 const period=bed-mix,newSamples=source.samples.slice();
 for(let f=0;f<length;f++){
  const j=f%period;
  for(let c=0;c<channels;c++){
   const x=donor.samples[j*channels+c];
   const value=f>=period&&j<mix
    ?Math.round((donor.samples[(period+j)*channels+c]*(mix-j)+x*(j+1))/(mix+1))
    :x;
   newSamples[(first+f)*channels+c]=value;
  }
 }
 return {audio:{rate,channels,samples:newSamples},frames:count,replaced:length,repeats:Math.floor((length-1)/period),crossfadeFrames:mix};
}

function clock(frame:number,rate:number){
 const ms=Math.floor(frame*1000/rate);
 return String(Math.floor(ms/3600000)).padStart(2,'0')+':'+String(Math.floor(ms/60000)%60).padStart(2,'0')+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')+'.'+String(ms%1000).padStart(3,'0');
}
export async function wavCueSheet(source:ArrayBuffer,paper:string){
 if(paper!=='A4'&&paper!=='Letter')throw Error('Choose A4 or Letter paper.');
 const {audio,markers,labels,total}=readWavCueTable(source),{rate,channels}=audio;
 const {PDFDocument,PageSizes,StandardFonts,rgb}=await import('pdf-lib');
 const pdf=await PDFDocument.create();
 pdf.setTitle('WAV cue sheet');pdf.setAuthor('PDF Studio');pdf.setCreator('PDF Studio');
 const font=await pdf.embedFont(StandardFonts.Helvetica),bold=await pdf.embedFont(StandardFonts.HelveticaBold);
 const pages=Math.ceil(markers.length/25),paperSize=paper==='A4'?PageSizes.A4:PageSizes.Letter;
 for(let pageIndex=0;pageIndex<pages;pageIndex++){
  const page=pdf.addPage(paperSize),{width,height}=page.getSize(),top=height-45;
  const ink=rgb(.12,.17,.23),rule=rgb(.74,.79,.83);
  const draw=(text:string,x:number,y:number,size=9,strong=false)=>page.drawText(text,{x,y,size,font:strong?bold:font,color:ink});
  draw('WAV cue sheet',42,top,22,true);
  draw(rate+' Hz | '+(channels===1?'Mono':'Stereo')+' | '+total+' frames',42,top-24,10);
  draw('Time is rounded down to milliseconds. Frame offsets are exact and zero-based.',42,top-43);
  const y=top-69;
  draw('Check',42,y,9,true);draw('Frame',88,y,9,true);draw('Time',161,y,9,true);draw('Cue label',255,y,9,true);
  for(const [i,m] of markers.slice(pageIndex*25,pageIndex*25+25).entries()){
   const row=y-24-i*22;
   page.drawLine({start:{x:42,y:row-12},end:{x:width-42,y:row-12},thickness:.45,color:rule});
   page.drawRectangle({x:44,y:row,width:8,height:8,borderWidth:.7,borderColor:ink});
   draw(String(m.frame),88,row);draw(clock(m.frame,rate),161,row);
   const label=labels.get(m.id)||'(Unlabeled cue)';
   const column=width-42-255;
   if(font.widthOfTextAtSize(label,9)<=column)draw(label,255,row);
   else{
    // A bounded 80-character printable-ASCII label fits two lines at 7.5 pt.
    let limit=1;
    while(limit<label.length&&font.widthOfTextAtSize(label.slice(0,limit+1),7.5)<=column)limit++;
    const tail=label.slice(limit);
    if(font.widthOfTextAtSize(tail,7.5)>column)throw Error('A cue label cannot fit this paper size.');
    draw(label.slice(0,limit),255,row,7.5);
    if(tail)draw(tail,255,row-9,7.5);
   }
  }
  draw('Page '+(pageIndex+1)+' of '+pages,42,36);
 }
 const bytes=await pdf.save();
 return {bytes,count:markers.length,pages};
}
