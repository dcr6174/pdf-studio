import {OMR_PAPERS} from './omr-sheet.ts';
export type ClassroomKind='arithmetic'|'rubric'|'dictation';
export type SheetOptions={paper:keyof typeof OMR_PAPERS; operation:string; level:string; count:string; seed:string; content:string; title:string};
type Line={text:string; x:number; y:number; size:number; bold?:boolean};
type Rule={x:number; end:number; y:number};
type Page={label:string; lines:Line[]; rules:Rule[]};
const operators=['addition','subtraction','multiplication','division','mixed'] as const;
const levels=['starter','practice','challenge'];
const glyphs=['+','−','×','÷'];
function fail(message:string):never{throw Error(message);}
function latin(value:string,max:number){
  if(value.length>max||!/^[\x20-\x7e\u00a0-\u00ff–—‘’“”€]*$/.test(value))fail('Use at most '+max+' characters from the Latin alphabet, numbers or standard punctuation.');
  return value;
}
export function classroomDefaults(kind:ClassroomKind):SheetOptions{
  return {paper:'a4', operation:'addition',level:'starter',count:'12',seed:'42',title:'',
    content:kind==='rubric'?'Evidence | 6 | Gives two relevant examples\nExplanation | 4 | Connects the examples to the conclusion':kind==='dictation'?'bright | The bright light is on.\nquiet | We sat in a quiet room.\ncareful | Be careful on the steps.':''};
}
function integer(value:string,lo:number,hi:number){
  if(!/^\d{1,10}$/.test(value)||Number(value)<lo||Number(value)>hi)fail('Enter a whole number from '+lo+' to '+hi+'.');
  return Number(value);
}
export function arithmeticProblems(options:SheetOptions){
  const mode=operators.findIndex(op=>op===options.operation), level=levels.indexOf(options.level);
  if(mode<0||level<0)fail('Choose an operation and difficulty.');
  const count=integer(options.count,1,120);
  let state=integer(options.seed,0,4294967295);
  const pick=(lo:number,hi:number)=>{
    state=(Math.imul(1664525,state)+1013904223)>>>0;
    return lo+Math.floor(state/4294967296*(hi-lo+1));
  };
  return Array.from({length:count},(_,i)=>{
    const op=mode===4?i%4:mode;
    const left=level===0?pick(1,9):level===1?pick(10,99):pick(100,999);
    let a=left,b=pick(2,level===2?19:9), answer:number;
    if(op===0){if(level===0)b=pick(0,9-a);answer=a+b;}
    else if(op===1){if(level===0)b=pick(0,a);answer=a-b;}
    else if(op===2)answer=a*b;
    else {a=left*b;answer=left;}
    return {a,b,op:glyphs[op],answer};
  });
}
function rows(value:string,max:number){
  if(value.length>8192)fail('Keep the worksheet input below 8,192 characters.');
  const entries=value.split(/\r\n?|\n/).map(r=>r.trim()).filter(Boolean);
  if(!entries.length||entries.length>max)fail('Enter 1 to '+max+' nonblank rows.');
  return entries.map(r=>r.split('|').map(cell=>cell.trim()));
}
export function buildClassroom(kind:ClassroomKind, options:SheetOptions){
  const paper=OMR_PAPERS[options.paper];
  if(!paper)fail('Choose A4 or US Letter.');
  const title=latin(options.title.trim(),38)||(kind==='arithmetic'?'Arithmetic practice':kind==='rubric'?'Scoring rubric':'Spelling dictation');
  const primary:Page[]=[], key:Page[]=[];
  const start=(pages:Page[],label:string,heading:string,caption:string)=>{
    const page:Page={label, lines:[{text:heading,x:42,y:58,size:Math.min(20,(paper.width-84)/heading.length),bold:true},{text:caption,x:42,y:84,size:11}],rules:[]};
    pages.push(page);return page;
  };
  const fit=(text:string,size:number,available:number)=>Math.min(size,available/Math.max(1,text.length));
  const put=(page:Page,text:string,x:number,y:number,size=12,bold=false,cap=paper.width-x-42)=>page.lines.push({text,x,y,size:fit(text,size,cap),bold});
  function wrap(text:string){
    if(text.length<=48)return [text];
    const space=text.lastIndexOf(' ',48), split=space>30?space:48;
    return [text.slice(0,split),text.slice(split).trimStart()];
  }
  const rule=(page:Page,x:number,end:number,y:number)=>page.rules.push({x,end,y});
  const name='Name: ___________________________    Date: ______________';
  if(kind==='arithmetic'){
    const problems=arithmeticProblems(options), per=24;
    for(let i=0;i<problems.length;i+=per){
      const caption='Set '+options.seed+'  |  Questions '+(i+1)+'–'+Math.min(i+per,problems.length);
      const page=start(primary,'Practice sheet',title,caption), answers=start(key,'Answer key',title+' / key',caption);
      put(page,name,42,108,11);
      problems.slice(i,i+per).forEach(({a,b,op,answer},j)=>{
        const x=j%2===0?42:Math.round(paper.width/2)+12,y=161+50*Math.floor(j/2);
        put(page,(i+j+1)+'.  '+a+' '+op+' '+b+' =',x,y,14);
        rule(page,x+128,x+218,y+2);
        put(answers,(i+j+1)+'.  '+a+' '+op+' '+b+' = '+answer,x,y,13);
      });
    }
  }else if(kind==='rubric'){
    const criteria=rows(options.content,30).map((r,i)=>{
      if(r.length!==3||!r[0]||!r[2])fail('Row '+(i+1)+': enter criterion | points | evidence.');
      return {criterion:latin(r[0],36),maximum:integer(r[1],1,100),evidence:latin(r[2],82)};
    });
    const maximum=criteria.reduce((sum,c)=>sum+c.maximum,0);
    for(let i=0;i<criteria.length;i+=8){
      const final=i+8>=criteria.length,page=start(primary,'Rubric page',title,'Score each criterion using the evidence shown.');
      put(page,name,42,108,11);
      criteria.slice(i,i+8).forEach((r,j)=>{
        const y=157+64*j;
        put(page,(i+j+1)+'.  '+r.criterion,42,y,13,true,paper.width-216);
        put(page,'Score: ____ / '+r.maximum,paper.width-156,y);
        wrap(r.evidence).forEach((line,k)=>put(page,line,42,y+16+12*k,10));
        rule(page,42,paper.width-42,y+33);
      });
      if(final){
        put(page,'Total score: ____ / '+maximum,42,681,13,true);
        put(page,'Feedback:',42,713);
        rule(page,103,paper.width-42,715);
        rule(page,42,paper.width-42,740);
      }
    }
  }else{
    const dictation=rows(options.content,72).map((r,i)=>{
      if(r.length>2||!r[0])fail('Row '+(i+1)+': enter a word or phrase, optionally followed by | then a clue sentence.');
      return {word:latin(r[0],38),phrase:latin(r[1]||'',82)};
    });
    for(let i=0;i<dictation.length;i+=12){
      const caption='Items '+(i+1)+'–'+Math.min(i+12,dictation.length);
      const page=start(primary,'Student sheet',title,caption), reader=start(key,'Reader script',title+' / reader',caption);
      put(page,name,42,108,11);
      dictation.slice(i,i+12).forEach((r,j)=>{
        const y=149+49*j;
        put(page,String(i+j+1)+'.',42,y,14,true);
        rule(page,72,paper.width-42,y+2);
        put(reader,(i+j+1)+'.  '+r.word,42,y,14,true);
        if(r.phrase)wrap(r.phrase).forEach((line,k)=>put(reader,line,61,y+16+12*k,10));
      });
    }
  }
  for(const set of [primary,key])set.forEach((page,i)=>put(page,'Page '+(i+1)+' of '+set.length,42,paper.height-32,10));
  return {paper,primary,key};
}
export async function exportClassroom(sheet:ReturnType<typeof buildClassroom>, role:'primary'|'key'){
  if(!sheet[role].length)fail('There are no pages of this kind.');
  const {PDFDocument,StandardFonts,rgb}=await import('pdf-lib');
  const pdf=await PDFDocument.create();
  pdf.setTitle(sheet[role][0].label);
  pdf.setCreator('PDF Studio');
  const regular=await pdf.embedFont(StandardFonts.Helvetica),bold=await pdf.embedFont(StandardFonts.HelveticaBold);
  for(const model of sheet[role]){
    const {width,height}=sheet.paper,page=pdf.addPage([width,height]);
    for(const line of model.lines){
      const font=line.bold?bold:regular;
      const available=width-line.x-42;
      if(available<=0)fail('Worksheet text does not fit.');
      const size=Math.min(line.size,line.size*available/Math.max(1,font.widthOfTextAtSize(line.text,line.size)));
      page.drawText(line.text,{x:line.x,y:height-line.y,size,font,color:rgb(.05,.07,.11)});
    }
    for(const line of model.rules)page.drawLine({start:{x:line.x,y:height-line.y},end:{x:line.end,y:height-line.y},thickness:.59,color:rgb(.32,.37,.44)});
  }
  return pdf.save();
}
