export const OMR_PAPERS = {a4:{name:'A4',width:210*72/25.4,height:297*72/25.4},letter:{name:'US Letter',width:612,height:792}} as const;
export type OmrConfig = {paper:keyof typeof OMR_PAPERS; questions:number; choices:number; title:string};
export type OmrCommand =
  | {kind:'text';x:number;y:number;size:number;text:string;bold?:boolean}
  | {kind:'line';x:number;y:number;ex:number;ey:number}
  | {kind:'bubble';x:number;y:number;r:number};
export const OMR_SAMPLE:OmrConfig={paper:'a4',questions:75,choices:4,title:'Weekly practice'};
export const OMR_DEFAULT:OmrConfig={paper:'a4',questions:30,choices:4,title:''};
export function buildOmr(config:OmrConfig){
  const paper=OMR_PAPERS[config.paper];
  if(!paper)throw Error('Choose a paper size.');
  if(!Number.isInteger(config.questions)||config.questions<1||config.questions>200)throw Error('Use 1 to 200 questions.');
  if(!Number.isInteger(config.choices)||config.choices<2||config.choices>6)throw Error('Choose 2 to 6 answers per question.');
  if(!/^[ -~]{0,52}$/.test(config.title))throw Error('Use up to 52 characters: English letters, numbers and standard punctuation.');
  const title=config.title.trim()||'Practice Answer Sheet';
  const rowsPerColumn=Math.floor((paper.height-212)/20),perPage=2*rowsPerColumn;
  const pageCount=Math.ceil(config.questions/perPage);
  const options='ABCDEF'.slice(0,config.choices).split('');
  const pages=Array.from({length:pageCount},(_,pageIndex)=>{
    const first=pageIndex*perPage+1,last=Math.min(first+perPage-1,config.questions);
    const commands:OmrCommand[]=[];
    const text=(value:string,x:number,y:number,size=10,bold=false)=>commands.push({kind:'text',x,y,size,text:value,bold});
    const line=(x:number,y:number,ex:number,ey=y)=>commands.push({kind:'line',x,y,ex,ey});
    const margin=36,center=paper.width/2, colWidth=center-margin;
    text('MULTIPLE-CHOICE PRACTICE',margin,45,10,true);
    text(title,margin,70,Math.min(17,(paper.width-2*margin)/title.length),true);
    text('Name or ID',margin,103,10,true);line(margin+60,104,center+32);
    text('Date',center+53,103,10,true);line(center+79,104,paper.width-margin);
    text('Mark one answer per question. Keep marks inside the circles.',margin,125);
    line(margin,139,paper.width-margin,139);
    const pageQuestions=last-first+1;
    const usedCols=pageQuestions>rowsPerColumn?2:1;
    if(usedCols===2)line(center,154,center,paper.height-54);
    for(let col=0;col<usedCols;col++){
      const base=margin+col*colWidth+(col?12:0), bubbleStart=base+48, step=26;
      text('No.',base,158,10,true);
      options.forEach((letter,i)=>text(letter,bubbleStart+step*i-3,158,10,true));
      for(let row=0;row<rowsPerColumn;row++){
        const question=first+col*rowsPerColumn+row;
        if(question>last)break;
        const y=174+20*row;
        text(String(question)+'.',base,y+3);
        options.forEach((_,i)=>commands.push({kind:'bubble',x:bubbleStart+step*i,y,r:5}));
      }
    }
    line(margin,paper.height-44,paper.width-margin);
    text('Questions '+first+' to '+last,margin,paper.height-29);
    text('Page '+(pageIndex+1)+' of '+pageCount,paper.width-margin-66,paper.height-29);
    return {first,last,commands};
  });
  return {paper,pages,perPage,title};
}
export type OmrSheet=ReturnType<typeof buildOmr>;

export async function exportOmrPdf(sheet:OmrSheet){
  const {PDFDocument, StandardFonts, rgb}=await import('pdf-lib');
  const document=await PDFDocument.create();
  document.setTitle(sheet.title);
  document.setCreator('PDF Studio');
  const regular=await document.embedFont(StandardFonts.Helvetica), bold=await document.embedFont(StandardFonts.HelveticaBold);
  const {width,height}=sheet.paper, black=rgb(0,0,0);
  for(const model of sheet.pages){
    const page=document.addPage([width,height]);
    for(const command of model.commands){
      const {x,y}=command;
      if(command.kind==='text')page.drawText(command.text,{x,y:height-y,size:command.size,font:command.bold?bold:regular,color:black});
      else if(command.kind==='line')page.drawLine({start:{x,y:height-y},end:{x:command.ex,y:height-command.ey},thickness:.65,color:black});
      else page.drawCircle({x,y:height-y,size:command.r,borderColor:black,borderWidth:.85});
    }
  }
  return document.save();
}
