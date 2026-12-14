'use client';
import {useEffect,useEffectEvent,useLayoutEffect,useRef,useState,type ReactNode} from 'react';
import type {TextWorkerClient} from '@/lib/text-worker-client';
import type {TextView} from '@/lib/text-worker-protocol';

export type PagePoint={x:number;y:number;word:boolean};
type Props={
  page:number;count:number;zoom:number;hidden:boolean;busy:boolean;
  bytes?:Uint8Array;client?:TextWorkerClient;surface?:TextView;
  open:(index:number,point?:PagePoint)=>Promise<boolean>;
  children:ReactNode;
};

// The scroll rail owns the page sizes. Only neighbours within view need
// bitmaps. The active sheet still uses the full resolution editing surface.
function Preview({client,bytes,index,resize}:{client:TextWorkerClient;bytes:Uint8Array;index:number;resize:(index:number,ratio:number)=>void}){
  const canvas=useRef<HTMLCanvasElement>(null);
  const setRatio=useEffectEvent(resize);
  useEffect(()=>{
    let valid=true;
    const timer=setTimeout(()=>{
      void client.inspect(bytes,index,1).then(view=>{
        const c=canvas.current;
        if(!valid||!c)return;
        c.width=view.width;
        c.height=view.height;
        c.getContext('2d')?.putImageData(new ImageData(new Uint8ClampedArray(view.rgba),c.width,c.height),0,0);
        setRatio(index,view.width/view.height);
      }).catch(()=>{/* A tap opens the full page with its normal error and retry controls. */});
    },110);
    return ()=>{valid=false;clearTimeout(timer);};
  },[client,bytes,index]);
  return <canvas ref={canvas} aria-hidden="true"/>;
}

export function ContinuousPDF({page,count,zoom,hidden,busy,client,bytes,surface,open,children}:Props){
  const rail=useRef<HTMLDivElement>(null);
  const passive=useRef<number|null>(null);
  const switching=useRef(false);
  const [near,setNear]=useState<Set<number>>(()=>new Set());
  function resize(index:number,ratio:number){
    const sheet=rail.current?.children[index] as HTMLElement|undefined;
    if(sheet)sheet.style.aspectRatio=String(ratio);
  }
  useLayoutEffect(()=>{
    const el=rail.current;
    if(!el||!surface)return;
    const current=el.querySelector<HTMLElement>('[data-current]');
    if(current)resize(Number(current.dataset.sheet),surface.width/surface.height);
  },[surface]);
  useLayoutEffect(()=>{
    const el=rail.current,board=el?.parentElement;
    if(!el||!board)return;
    if(hidden){board.scrollTo(0,0);return;}
    const sheet=el.children[page] as HTMLElement|undefined;
    if(sheet && passive.current!==page){
      board.scrollTo({top:sheet.offsetTop});
    }
    passive.current=null;
  },[page,hidden,count]);

  async function activate(index:number,point?:PagePoint){
    if(busy||switching.current||page===index)return;
    switching.current=true;
    passive.current=index;
    try{
      if(!await open(index,point)){
        passive.current=null;
        rail.current?.querySelector('textarea')?.scrollIntoView({block:'center',inline:'nearest'});
      }
    }finally{switching.current=false;}
  }
  const onSettled=useEffectEvent(()=>{
    const el=rail.current,board=el?.parentElement;
    if(!el||!board||busy||hidden||!count||!board.clientHeight)return;
    const y=board.getBoundingClientRect().top+board.clientHeight*.46;
    let low=0,high=count-1;
    while(low<high){
      const mid=(low+high)>>1;
      if(el.children[mid].getBoundingClientRect().bottom<y)low=mid+1;
      else high=mid;
    }
    if(board.scrollTop<2)low=0;
    else if(board.scrollTop+board.clientHeight>=board.scrollHeight-2)low=count-1;
    void activate(low);
  });
  useEffect(()=>{
    const el=rail.current,board=el?.parentElement;
    if(!board||!el||hidden||count<2)return;
    const observer=new IntersectionObserver(entries=>{
      setNear(previous=>{
        const next=new Set(previous);
        for(const entry of entries){
          const index=Number((entry.target as HTMLElement).dataset.sheet);
          if(entry.isIntersecting)next.add(index);else next.delete(index);
        }
        return next;
      });
    },{root:board,rootMargin:'65% 0px'});
    for(const child of el.children)observer.observe(child);
    let timer:ReturnType<typeof setTimeout>;
    const scroll=()=>{clearTimeout(timer);timer=setTimeout(()=>onSettled(),135);};
    board.addEventListener('scroll',scroll,{passive:true});
    return ()=>{observer.disconnect();board.removeEventListener('scroll',scroll);clearTimeout(timer);};
  },[count,hidden]);
  return <div ref={rail} hidden={hidden} className="flow-rail" style={{width:'min('+zoom*100+'%, '+Math.round(972*zoom)+'px)'}}>
    {Array.from({length:Math.max(count,page+1)},(_,i)=>
      <div key={i} className="flow-sheet" data-sheet={i} data-current={i===page?'':undefined}>

        {page===i?children:<button type="button" className="flow-preview" aria-label={'Edit page '+(i+1)}
          onClick={e=>{
            const rect=e.currentTarget.getBoundingClientRect();
            void activate(i,e.detail?{x:(e.clientX-rect.left)/rect.width,y:(e.clientY-rect.top)/rect.height,word:e.detail>1}:undefined);
          }}>
          {near.has(i)&&!hidden&&client&&bytes&&<Preview client={client} bytes={bytes} index={i} resize={resize}/>}
        </button>}
        <span className="flow-number" aria-hidden="true">{i+1} / {count||1}</span>
      </div>
    )}
  </div>;
}
