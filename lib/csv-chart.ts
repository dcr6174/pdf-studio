export const MAX_CSV_BYTES = 256 * 1024;
export const MAX_ROWS = 200;
export const SAMPLE_CSV = 'Branch,Week,Net\n"Hyderabad, South",1,12.5\n"విజయవాడ",2,-4.75\n"Chennai ""Central""",3,8';
export const modes = {bar:'Bar', line:'Line', histogram:'Histogram', scatter:'Scatter', pie:'Pie'} as const;
export type Mode = keyof typeof modes;
export type Dataset = {headers:string[]; rows:string[][]};

export function readCsv(source:string):Dataset {
  if (source.length > MAX_CSV_BYTES || new TextEncoder().encode(source).length > MAX_CSV_BYTES) {
    throw Error('Use a UTF-8 CSV up to 256 KiB.');
  }
  source=source.replace(/^\uFEFF/,'');
  const records:string[][]=[];
  let row:string[]=[], field='', quoted=false, closed=false;
  const endField=()=> {
    row.push(field);
    if(row.length>32)throw Error('Use 32 columns or fewer.');
    field=''; closed=false;
  };
  const endRow=()=> {
    endField();
    if(row.length>1||row[0].trim())records.push(row);
    if(records.length>MAX_ROWS+1)throw Error('Use 200 data rows or fewer.');
    row=[];
  };
  for(let i=0;i<source.length;i++){
    const c=source[i];
    if(quoted){
      if(c==='"'){
        if(source[i+1]==='"'){field+='"';i++;}
        else{quoted=false;closed=true;}
      }else field+=c;
    }else if(c===',')endField();
    else if(c==='\r'||c==='\n'){
      endRow();
      if(c==='\r'&&source[i+1]==='\n')i++;
    }else if(c==='"'&&!field&&!closed)quoted=true;
    else if(c==='"'||closed)throw Error('Check quotes on CSV record '+(records.length+1)+'.');
    else field+=c;
    if(field.length>512)throw Error('Keep each cell to 512 characters or fewer.');
  }
  if(quoted)throw Error('A quoted CSV field is not closed.');
  if(field||row.length||closed)endRow();
  const headers=records.shift()?.map((v,i)=>v.trim()||'Column '+(i+1));
  if(!headers||headers.length<2||!records.length)throw Error('Add a header, at least two columns and one data row.');
  const bad=records.findIndex(r=>r.length!==headers.length);
  if(bad>=0)throw Error('Data row '+(bad+1)+' has a different number of columns than the header.');
  return {headers, rows:records};
}

function numeric(value:string, index:number, name:string){
  const raw=value.trim();
  const number=Number(raw);
  if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(raw)||!Number.isFinite(number)||
    Math.abs(number)>1e12||(number!==0&&Math.abs(number)<1e-12)||(number===0&&/[1-9]/.test(raw.split(/[eE]/,1)[0]))){
    throw Error('Data row '+(index+1)+': “'+name+'” needs a number between −1e12 and 1e12 (use a decimal point, without currency or grouping).');
  }
  return number;
}

export type ChartRow={label:string; value:number; x?:number};
export type Chart={mode:Mode; rows:ChartRow[]; axisX:string; axisY:string};
export function buildChart(data:Dataset, mode:Mode, x:number, y:number):Chart{
  if(data.headers[x]===undefined||data.headers[y]===undefined)throw Error('Choose two available columns.');
  let rows:ChartRow[]=data.rows.map((r,i)=>({
    label:mode==='scatter'?'Row '+(i+1):(r[x].trim()||'Row '+(i+1)),
    value:numeric(r[y],i,data.headers[y]),
    ...(mode==='scatter'?{x:numeric(r[x],i,data.headers[x])}:{}),
  }));
  if(mode==='pie'){
    if(rows.some(row=>row.value<0)||!rows.some(row=>row.value>0))throw Error('Pie charts need nonnegative values and at least one positive value.');
    if(rows.filter(row=>row.value>0).length>12)throw Error('Use at most 12 positive categories in a pie chart, or choose Bar.');
  }
  if(mode==='histogram'){
    const values=rows.map(row=>row.value);
    const min=Math.min(...values),max=Math.max(...values);
    if(min===max)rows=[{label:fmt(min),value:values.length}];
    else {
      const count=Math.min(12,Math.max(2,Math.ceil(Math.sqrt(values.length))));
      const step=(max-min)/count, totals=new Array<number>(count).fill(0);
      for(const value of values)totals[Math.min(count-1,Math.floor((value-min)/step))]++;
      rows=totals.map((value,i)=>({value,label:fmt(min+i*step)+' to '+fmt(i===count-1?max:min+(i+1)*step)}));
    }
    return {mode,rows,axisX:data.headers[y],axisY:'Count'};
  }
  return {mode,rows,axisX:data.headers[x],axisY:data.headers[y]};
}

export const fmt=(n:number)=>new Intl.NumberFormat('en',{maximumSignificantDigits:8, notation:Math.abs(n)>=1e7||(n!==0&&Math.abs(n)<0.001)?'scientific':'standard',useGrouping:false}).format(n);
const escapeXml=(value:string)=>Array.from(value).filter(c=>{const n=c.codePointAt(0)!;return n===9||n===10||n===13||(n>=32&&n<0xd800)||(n>=0xe000&&n<=0xfffd)||n>=0x10000;}).join('').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]??''));
const cut=(value:string,count=16)=>Array.from(value).length>count?Array.from(value).slice(0,count-1).join('')+'…':value;
const colors=['#4632b7','#146a9b','#b13f4e','#127354','#a05a00','#982d97','#285e6e','#7143a8','#526414','#b04812','#ad326c','#284579'];

export function chartSvg(chart:Chart, selected=-1){
  const {rows,mode,axisX,axisY}=chart;
  const left=78,right=688,top=56,bottom=322,w=right-left,h=bottom-top;
  const text=(x:number,y:number,value:string,opts='')=>'<text x="'+x+'" y="'+y+'" '+opts+'>'+escapeXml(value)+'</text>';
  const line=(x1:number,y1:number,x2:number,y2:number,color='#cbd5e1',width=1)=>'<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+color+'" stroke-width="'+width+'"/>';
  const parts=[text(left,32,modes[mode]+' · '+cut(axisY,45),'font-size="23" font-weight="700"')];
  const xs=rows.map(row=>row.x??0),ys=rows.map(row=>row.value);
  if(mode==='pie'){
    const total=ys.reduce((a,b)=>a+b,0);
    let angle=-Math.PI/2,colorIndex=0;
    rows.forEach(({label,value},i)=>{
      if(!value)return;
      const fraction=value/total, stop=angle+fraction*2*Math.PI, color=colors[colorIndex];
      if(1-fraction<1e-10)parts.push('<circle cx="231" cy="200" r="127" fill="'+color+'"/>');
      else parts.push('<path d="M231 200 L'+(231+127*Math.cos(angle))+' '+(200+127*Math.sin(angle))+' A127 127 0 '+(fraction>.5?1:0)+' 1 '+(231+127*Math.cos(stop))+' '+(200+127*Math.sin(stop))+' Z" fill="'+color+'" stroke="'+(selected===i?'#111827':'white')+'" stroke-width="'+(selected===i?4:1)+'"/>');
      const keyY=75+24*colorIndex++;
      parts.push('<rect x="403" y="'+(keyY-11)+'" width="12" height="12" fill="'+color+'"/>',text(424,keyY,cut(label,20)+' · '+fmt(100*fraction)+'%'));
      angle=stop;
    });
  }else{
    const low=Math.min(0,...ys), high=Math.max(0,...ys);
    const dy=high-low||1, y=(v:number)=>bottom-(v-low)/dy*h;
    const xMin=Math.min(...xs),xMax=Math.max(...xs), slot=w/rows.length;
    const x=(i:number)=>mode==='scatter'?(xMin===xMax?left+w/2:left+(xs[i]-xMin)/(xMax-xMin)*w):left+(i+.5)*slot;
    for(let i=0;i<=4;i++){
      const value=low+(dy*i)/4;
      const tick=y(value);
      parts.push(line(left,tick,right,tick),text(left-8,tick+4,fmt(value),'text-anchor="end"'));
    }
    parts.push(line(left,y(0),right,y(0),'#475569',1.2),line(left,top,left,bottom,'#475569'));
    if(mode==='line')parts.push('<polyline fill="none" stroke="#4632b7" stroke-width="3" points="'+ys.map((v,i)=>x(i)+','+y(v)).join(' ')+'"/>');
    const stride=Math.ceil(rows.length/6);
    rows.forEach(({label,value},i)=>{
      if(mode==='bar'||mode==='histogram'){
        const bar=Math.min(slot*(mode==='histogram'?.92:.72),92);
        parts.push('<rect x="'+(x(i)-bar/2)+'" y="'+Math.min(y(0),y(value))+'" width="'+bar+'" height="'+Math.max(1,Math.abs(y(value)-y(0)))+'" fill="'+(selected===i?'#111827':value<0?'#b13f4e':'#4632b7')+'"/>');
      }else if(mode==='scatter'||rows.length<=80||selected===i)parts.push('<circle cx="'+x(i)+'" cy="'+y(value)+'" r="'+(selected===i?6:4)+'" fill="'+(selected===i?'#111827':'#4632b7')+'"/>');
      if(mode!=='scatter'&&i%stride===0)parts.push(text(x(i),bottom+20,cut(label,mode==='histogram'?12:14),'text-anchor="middle"'));
    });
    if(mode==='scatter'){
      for(let i=0;i<=(xMin===xMax?0:4);i++){
        const place=xMin===xMax?left+w/2:left+w*i/4;
        parts.push(text(place,bottom+20,fmt(xMin+(xMax-xMin)*i/4),'text-anchor="middle"'));
      }
    }
    parts.push(text((left+right)/2,bottom+52,cut(axisX,45),'text-anchor="middle" font-size="15" font-weight="700"'));
  }
  return '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="405" viewBox="0 0 720 405" role="img"><title>'+escapeXml(modes[mode]+' chart: '+axisY)+'</title><rect width="720" height="405" fill="white"/><g fill="#14213b" font-family="system-ui, sans-serif" font-size="13">'+parts.join('')+'</g></svg>';
}
