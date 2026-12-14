export type ProbeStatus='worked'|'unavailable'|'not tested';
export type SupportSnapshot={
  viewport:{width:number;height:number;screenWidth:number;screenHeight:number;dpr:number;touch:boolean};
  graphics:{canvas:ProbeStatus;webgl:ProbeStatus};
  local:{file:ProbeStatus;worker:ProbeStatus;wasm:ProbeStatus};
};
export type ReportSelection={layout:boolean;graphics:boolean;local:boolean};

export const DEFAULT_REPORT_SELECTION:ReportSelection={layout:true,graphics:true,local:true};

function numeric(value:number,min:number,max:number,fallback:number,places=0){
  if(!Number.isFinite(value)||value<min||value>max)return fallback;
  const by=10**places;return Math.round(value*by)/by;
}
export function normalizeViewport(v:SupportSnapshot['viewport']):SupportSnapshot['viewport'] {
  const dim=(n:number)=>numeric(n,0,1000000,0);
  return {width:dim(v.width),height:dim(v.height),screenWidth:dim(v.screenWidth),screenHeight:dim(v.screenHeight),dpr:numeric(v.dpr,.01,100,0,3),touch:v.touch===true};
}
export function reportStatus(s:ProbeStatus){
  return s==='worked'?'Worked in this tab':s==='not tested'?'Not checked':'Unavailable or blocked in this tab';
}
const dimensions=(w:number,h:number)=>w&&h?w+' × '+h+' CSS px':'Not reported';
export function layoutRows(raw:SupportSnapshot['viewport']):readonly (readonly [string,string])[]{
  const v=normalizeViewport(raw);
  return [
    ['Page viewport',dimensions(v.width,v.height)],
    ['Browser-reported screen',dimensions(v.screenWidth,v.screenHeight)],
    ['Device pixel ratio',v.dpr?String(v.dpr):'Not reported'],
    ['Touch input reported',v.touch?'Yes':'No'],
  ];
}
export function buildSupportReport(snapshot:SupportSnapshot,selected:ReportSelection){
  if(!selected.layout&&!selected.graphics&&!selected.local)throw new Error('Select at least one section to include.');
  const groups:string[]=[];
  if(selected.layout)groups.push('Display and input\n'+layoutRows(snapshot.viewport).map(([a,b])=>a+': '+b).join('\n'));
  if(selected.graphics)groups.push('Graphics\nCanvas 2D: '+reportStatus(snapshot.graphics.canvas)+'\nWebGL context: '+reportStatus(snapshot.graphics.webgl));
  if(selected.local)groups.push('Local processing\nRead a small local file: '+reportStatus(snapshot.local.file)+'\nBackground worker: '+reportStatus(snapshot.local.worker)+'\nWebAssembly: '+reportStatus(snapshot.local.wasm));
  return 'Browser support report\n'+groups.join('\n\n')+'\n\nChecks describe this tab at test time. They do not identify the device or diagnose the cause of a failure.\n';
}

export const SUPPORT_SAMPLE:SupportSnapshot={
  viewport:{width:360,height:780,screenWidth:360,screenHeight:800,dpr:2,touch:true},
  graphics:{canvas:'worked',webgl:'unavailable'},
  local:{file:'worked',worker:'worked',wasm:'worked'},
};
export function supportReportExample(input:string){
  if(input.trim()==='Layout only')return buildSupportReport(SUPPORT_SAMPLE,{layout:true,graphics:false,local:false});
  if(input.trim()==='Graphics only')return buildSupportReport(SUPPORT_SAMPLE,{layout:false,graphics:true,local:false});
  throw new Error('Use Layout only or Graphics only.');
}
