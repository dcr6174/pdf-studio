'use client';
import {StudioGlyph} from '@/components/studio-glyph';
import Link from 'next/link';
import {useEffect,useRef,useState} from 'react';
import {designHeader} from '@/lib/design-canvas';
import {SiteHeader} from '@/components/site-header';
import {spriteCss,spriteLayout,spriteLimits,type Sprite} from '@/lib/sprite-sheet';
import './sprite-sheet-studio.css';

type Source=Sprite&{bitmap:ImageBitmap;id:number;bytes:number};
function save(blob:Blob,name:string){
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');
  a.href=url;a.download=name;a.click();
  window.setTimeout(()=>URL.revokeObjectURL(url),60_000);
}
export function SpriteSheetStudio(){
  const records=useRef<Source[]>([]),generation=useRef(0),nextId=useRef(0),canvas=useRef<HTMLCanvasElement>(null);
  const [sources,setSources]=useState<Source[]>([]),[columns,setColumns]=useState('4'),[padding,setPadding]=useState('2'),[error,setError]=useState(''),[busy,setBusy]=useState(false);
  useEffect(()=>()=>{generation.current++;for(const source of records.current)source.bitmap.close();records.current=[];},[]);
  let layout:ReturnType<typeof spriteLayout>|undefined;
  let layoutError='';
  if(sources.length){
    try{layout=spriteLayout(sources,Number(columns||0),padding===''?-1:Number(padding));}catch(err){layoutError=(err as Error).message;}
  }
  useEffect(()=>{
    const node=canvas.current;
    if(!node||!sources.length)return;
    let sheet:ReturnType<typeof spriteLayout>;
    try{sheet=spriteLayout(sources,Number(columns||0),padding===''?-1:Number(padding));}catch{return;}
    node.width=sheet.width;node.height=sheet.height;
    const ctx=node.getContext('2d');
    if(ctx)sheet.frames.forEach((frame,index)=>ctx.drawImage(sources[index].bitmap,frame.x,frame.y));
  },[sources,columns,padding]);
  function update(next:Source[]){records.current=next;setSources(next);}
  async function intake(files:File[]){
    if(!files.length||busy)return;
    const before=records.current,added:Source[]=[],ticket=++generation.current;
    setError('');setBusy(true);
    try{
      if(before.length+files.length>spriteLimits.files||files.some(f=>f.size>spriteLimits.fileBytes)||before.reduce((n,s)=>n+s.bytes,0)+files.reduce((n,f)=>n+f.size,0)>spriteLimits.totalBytes)throw new Error('Add up to 24 images, 8 MiB each and 32 MiB total.');
      let pixels=before.reduce((n,s)=>n+s.width*s.height,0);
      for(const file of files){
        const bytes=new Uint8Array(await file.arrayBuffer());
        const dimensions=designHeader(bytes);
        if(bytes[0]===137){
          const view=new DataView(bytes.buffer);
          for(let offset=8;offset+12<=bytes.length;){
            const size=view.getUint32(offset);
            const chunk=view.getUint32(offset+4);
            if(chunk===0x6163544c)throw new Error('Choose a still image, not an animated PNG.');
            if(chunk===0x49444154||size>bytes.length-offset-12)break;
            offset+=size+12;
          }
        }
        if(dimensions.width>spriteLimits.axis||dimensions.height>spriteLimits.axis||pixels+dimensions.width*dimensions.height>spriteLimits.pixels)throw new Error('An image or the combined batch has too many pixels. Resize the images first.');
        if(ticket!==generation.current)return;
        let original:ImageBitmap;
        try{original=await createImageBitmap(file);}catch{throw new Error('An image could not be opened. Try a valid PNG, JPG or WebP.');}
        if(ticket!==generation.current){original.close();return;}
        const {width,height}=original;
        pixels+=width*height;
        if(width>spriteLimits.axis||height>spriteLimits.axis||pixels>spriteLimits.pixels){original.close();throw new Error('An image or the combined batch has too many pixels. Resize the images first.');}
        added.push({name:file.name,id:nextId.current++,bytes:file.size,width,height,bitmap:original});
      }
      if(ticket===generation.current)update([...before,...added]);
    }catch(err){if(ticket===generation.current)setError((err as Error).message);}
    finally{
      if(!added.every(source=>records.current.includes(source)))for(const source of added)source.bitmap.close();
      if(ticket===generation.current)setBusy(false);
    }
  }
  function move(index:number,direction:number){
    const next=[...records.current],target=index+direction;
    if(busy||target<0||target>=next.length)return;
    [next[index],next[target]]=[next[target],next[index]];
    update(next);
  }
  function remove(id:number){
    if(busy)return;
    records.current.find(source=>source.id===id)?.bitmap.close();
    update(records.current.filter(source=>source.id!==id));
  }
  async function download(zip:boolean){
    const node=canvas.current,sheet=layout;
    if(busy||!sheet||!node)return;
    setError('');setBusy(true);
    try{
      const png=await new Promise<Blob>((resolve,reject)=>node.toBlob(value=>value?resolve(value):reject(new Error('Could not create the PNG.')),'image/png'));
      if(!zip){save(png,'pdf-studio-sprite-sheet.png');return;}
      const {default:JSZip}=await import('jszip');
      const archive=new JSZip();
      archive.file(sheet.image,await png.arrayBuffer()).file('sprite-sheet.json',JSON.stringify(sheet,null,2)+'\n').file('sprite-sheet.css',spriteCss(sheet));
      save(await archive.generateAsync({type:'blob'}),'pdf-studio-sprite-sheet.zip');
    }catch(err){setError((err as Error).message);}
    finally{setBusy(false);}
  }
  return <div className="creative-shell"><SiteHeader/><main className="sprite-studio">
    <header><p className="sprite-kicker">PDF Studio Lab · Image</p><h1><StudioGlyph id="sprite-sheet-generator" size={36}/>Sprite Sheet Generator</h1><p>Arrange PNG, JPG or WebP images on one transparent sheet. Download the PNG or a ZIP with matching coordinates and CSS. Your files stay on your device.</p></header>
    <div className="sprite-work">
      <section className="sprite-card" aria-labelledby="sprites-label"><h2 id="sprites-label">1. Add and arrange images</h2>
        <label className="sprite-upload">Choose images<input type="file" accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp" multiple disabled={busy} onChange={event=>{void intake(Array.from(event.currentTarget.files??[]));event.currentTarget.value='';}}/></label>
        <p>Up to 24 still images. 8 MiB each; 32 MiB total.</p>
        {!!sources.length&&<ol>{sources.map((source,index)=><li key={source.id}><span><strong>{source.name}</strong><small>{source.width} × {source.height} px</small></span><div><button type="button" disabled={busy||index===0} aria-label={'Move '+source.name+' earlier'} onClick={()=>move(index,-1)}>↑</button><button type="button" disabled={busy||index===sources.length-1} aria-label={'Move '+source.name+' later'} onClick={()=>move(index,1)}>↓</button><button type="button" disabled={busy} aria-label={'Remove '+source.name} onClick={()=>remove(source.id)}>×</button></div></li>)}</ol>}
        <div className="sprite-fields"><label>Columns<input type="number" min="1" max="12" value={columns} disabled={busy} onChange={event=>setColumns(event.target.value)}/></label><label>Spacing (px)<input type="number" min="0" max="64" value={padding} disabled={busy} onChange={event=>setPadding(event.target.value)}/></label></div>
      </section>
      <section className="sprite-card" aria-labelledby="sprite-preview"><h2 id="sprite-preview">2. Preview and download</h2>
        {layout?<><p role="status">{layout.width} × {layout.height} px · {layout.frames.length} {layout.frames.length===1?'sprite':'sprites'}</p><div className="sprite-checker"><canvas ref={canvas} role="img" aria-label="Sprite sheet preview"/></div></>:<p>{layoutError||'Add images to see your sheet here.'}</p>}
        <div className="sprite-actions"><button type="button" disabled={busy||!layout} onClick={()=>void download(true)}>Download ZIP</button><button type="button" disabled={busy||!layout} onClick={()=>void download(false)}>Download PNG</button></div>
        <p>ZIP includes the transparent PNG, its frame coordinates as JSON, and CSS classes.</p>
        {error&&<p role="alert">{error}</p>}
      </section>
    </div>
    <nav className="sprite-card sprite-guides" aria-label="Sprite sheet guides"><h2>Learn to use your sprite sheet</h2><Link href="/lab/guides/sprite-sheet-generator">Use JSON frames in a game</Link><Link href="/lab/guides/use-css-sprites">Use CSS sprites in a web page</Link></nav>
  </main></div>;
}
