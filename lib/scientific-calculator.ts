export type AngleMode='deg'|'rad';
export type CalcContext={angle:AngleMode;ans:number;memory:number;x?:number};
type Node={kind:'number';value:number}|{kind:'symbol';name:string}|{kind:'unary';op:string;child:Node}|{kind:'binary';op:string;left:Node;right:Node}|{kind:'function';name:string;args:Node[]};
type Token={kind:'number'|'name'|'op';text:string};
const arity:Record<string,number>={sin:1,cos:1,tan:1,asin:1,acos:1,atan:1,sinh:1,cosh:1,tanh:1,asinh:1,acosh:1,atanh:1,log:1,ln:1,log2:1,sqrt:1,cbrt:1,abs:1,exp:1,floor:1,ceil:1,round:1,sign:1,ncr:2,npr:2,logbase:2,root:2,atan2:2,min:2,max:2};
const symbols=new Set(['pi','e','ans','mem','x']);
function tokenize(input:string){
 if(input.length>512)throw Error('Use at most 512 expression characters.');
 const source=input.replace(/×/g,'*').replace(/÷/g,'/').replace(/−/g,'-').replace(/π/g,'pi').replace(/√/g,'sqrt').replace(/²/g,'^2').replace(/³/g,'^3').toLowerCase();
 const tokens:Token[]=[];let p=0;
 while(p<source.length){
  if(/\s/.test(source[p])){p++;continue;}
  const tail=source.slice(p),number=tail.match(/^(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?/),name=tail.match(/^[a-z][a-z0-9]*/);
  if(number){tokens.push({kind:'number',text:number[0]});p+=number[0].length;}
  else if(name){tokens.push({kind:'name',text:name[0]});p+=name[0].length;}
  else if('+-*/^!%(),'.includes(source[p])){tokens.push({kind:'op',text:source[p++]});}
  else throw Error('Unsupported character: '+source[p]);
  if(tokens.length>256)throw Error('Expression is too complex.');
 }
 if(!tokens.length)throw Error('Enter an expression.');
 return tokens;
}
export function compileScientific(input:string){
 const tokens=tokenize(input);let pos=0;
 const peek=()=>tokens[pos],take=()=>tokens[pos++],accept=(v:string)=>peek()?.text===v?(pos++,true):false;
 const requireToken=(v:string)=>{if(!accept(v))throw Error('Expected '+v+'.');};
 function primary():Node{
  const t=take();if(!t)throw Error('Incomplete expression.');
  if(t.kind==='number'){const value=Number(t.text);if(!Number.isFinite(value))throw Error('Number is outside the supported range.');return {kind:'number',value};}
  if(t.text==='('){const value=sum();requireToken(')');return value;}
  if(t.kind==='name'){
   if(symbols.has(t.text))return {kind:'symbol',name:t.text};
   if(!Object.hasOwn(arity,t.text))throw Error('Unknown function or constant: '+t.text);
   requireToken('(');const args=[sum()];while(accept(','))args.push(sum());requireToken(')');
   if(args.length!==arity[t.text])throw Error(t.text+' expects '+arity[t.text]+' argument(s).');
   return {kind:'function',name:t.text,args};
  }
  throw Error('Expected a number, function or parentheses.');
 }
 function postfix():Node{let child=primary();while(peek()?.text==='!'||peek()?.text==='%'){child={kind:'unary',op:take().text,child};}return child;}
 function power():Node{const left=postfix();return accept('^')?{kind:'binary',op:'^',left,right:unary()}:left;}
 function unary():Node{if(accept('+'))return unary();if(accept('-'))return {kind:'unary',op:'-',child:unary()};return power();}
 function product():Node{let left=unary();while(peek()){
  const t=peek();let op:string;if(t.text==='*'||t.text==='/'){op=take().text;}
  else if(t.text==='('||t.kind==='name'){op='*';}else break;
  left={kind:'binary',op,left,right:unary()};
 }return left;}
 function sum():Node{let left=product();while(peek()?.text==='+'||peek()?.text==='-'){left={kind:'binary',op:take().text,left,right:product()};}return left;}
 const tree=sum();if(pos!==tokens.length)throw Error('Unexpected token: '+peek().text);
 return (ctx:CalcContext)=>evaluate(tree,ctx);
}
function finite(value:number){if(!Number.isFinite(value))throw Error('Undefined or outside the real-number range.');return Object.is(value,-0)?0:value;}
function integer(value:number,max=170){if(!Number.isSafeInteger(value)||value<0||value>max)throw Error('Use a whole number from 0 to '+max+'.');return value;}
function factorial(value:number){const n=integer(value);let v=1;for(let i=2;i<=n;i++)v*=i;return v;}
function combinatoric(a:number,b:number,choose:boolean){const n=integer(a),r=integer(b);if(r>n)throw Error('r cannot exceed n.');let out=1;const k=choose?Math.min(r,n-r):r;for(let i=1;i<=k;i++)out*=choose?(n-k+i)/i:n-i+1;return out<=Number.MAX_SAFE_INTEGER?Math.round(out):out;}
function evaluate(node:Node,ctx:CalcContext):number{
 if(node.kind==='number')return node.value;
 if(node.kind==='symbol'){
  if(node.name==='x'&&ctx.x===undefined)throw Error('x is available in Graph mode.');
  return finite(node.name==='pi'?Math.PI:node.name==='e'?Math.E:node.name==='ans'?ctx.ans:node.name==='mem'?ctx.memory:ctx.x!);
 }
 if(node.kind==='unary'){const a=evaluate(node.child,ctx);return finite(node.op==='!'?factorial(a):node.op==='%'?a/100:-a);}
 if(node.kind==='binary'){
  const a=evaluate(node.left,ctx),b=evaluate(node.right,ctx);
  if(node.op==='/'&&b===0)throw Error('Cannot divide by zero.');
  return finite(node.op==='+'?a+b:node.op==='-'?a-b:node.op==='*'?a*b:node.op==='/'?a/b:Math.pow(a,b));
 }
 const [a,b]=node.args.map(n=>evaluate(n,ctx)),rad=ctx.angle==='deg'?a*Math.PI/180:a,angle=(x:number)=>ctx.angle==='deg'?x*180/Math.PI:x;
 const cleanTrig=(v:number)=>Math.abs(v)<1e-15?0:v;
 let value:number;
 switch(node.name){
  case 'sin':value=cleanTrig(Math.sin(rad));break;
  case 'cos':value=cleanTrig(Math.cos(rad));break;
  case 'tan':if(Math.abs(Math.cos(rad))<1e-14)throw Error('Tangent is undefined at this angle.');value=cleanTrig(Math.tan(rad));break;
  case 'asin':value=angle(Math.asin(a));break;case 'acos':value=angle(Math.acos(a));break;case 'atan':value=angle(Math.atan(a));break;case 'atan2':if(a===0&&b===0)throw Error('atan2 is undefined at the origin.');value=angle(Math.atan2(a,b));break;
  case 'sinh':value=Math.sinh(a);break;case 'cosh':value=Math.cosh(a);break;case 'tanh':value=Math.tanh(a);break;
  case 'asinh':value=Math.asinh(a);break;case 'acosh':value=Math.acosh(a);break;case 'atanh':value=Math.atanh(a);break;
  case 'log':value=Math.log10(a);break;case 'ln':value=Math.log(a);break;case 'log2':value=Math.log2(a);break;
  case 'logbase':if(b<=0||b===1)throw Error('Logarithm base must be positive and not 1.');value=Math.log(a)/Math.log(b);break;
  case 'sqrt':value=Math.sqrt(a);break;case 'cbrt':value=Math.cbrt(a);break;
  case 'root':if(b===0)throw Error('Root degree cannot be zero.');value=a<0&&Number.isSafeInteger(b)&&Math.abs(b)%2===1?-Math.pow(-a,1/b):Math.pow(a,1/b);break;
  case 'abs':value=Math.abs(a);break;case 'exp':value=Math.exp(a);break;
  case 'floor':value=Math.floor(a);break;case 'ceil':value=Math.ceil(a);break;case 'round':value=Math.round(a);break;case 'sign':value=Math.sign(a);break;
  case 'ncr':value=combinatoric(a,b,true);break;case 'npr':value=combinatoric(a,b,false);break;
  case 'min':value=Math.min(a,b);break;case 'max':value=Math.max(a,b);break;
  default:throw Error('Unsupported function.');
 }
 return finite(value);
}
export function scientificValue(input:string,ctx:CalcContext){return compileScientific(input)(ctx);}
export function scientificFormat(value:number){return finite(value).toPrecision(12).replace(/(?:\.0+|(\.\d*?[1-9])0+)(?=e|$)/,'$1');}
export const scientificTool={slug:'premium-scientific-calculator',title:'Premium Scientific Calculator',category:'Calculators',description:'Advanced scientific calculator with trigonometry, logarithms, powers, factorials, combinations, memory, history and function graphs.'} as const;
export function searchScientificTool(query:string,category='All'){const haystack=(scientificTool.title+' '+scientificTool.description+' '+scientificTool.slug).toLowerCase().replace(/-/g,' ');return (category==='All'||category==='Calculators')&&query.toLowerCase().trim().split(/\s+/).filter(Boolean).every(t=>haystack.includes(t))?[scientificTool]:[];}

/** Bounded central differences and composite Simpson integration. Numerical estimates, not symbolic calculus. */
export function numericalDerivative(expression:string,x:number,step:number,ctx:CalcContext){
 if(!Number.isFinite(x)||Math.abs(x)>1e6||!Number.isFinite(step)||step<=0||step>100||x+step===x||x-step===x)throw Error('Choose a finite x within ±1,000,000 and a positive usable step up to 100.');
 const fn=compileScientific(expression),at=(v:number)=>fn({...ctx,x:v});
 const half=step/2;if(x+half===x||x-half===x)throw Error('Step is too small at this x value.');
 const full=(at(x+step)-at(x-step))/(2*step),fine=(at(x+half)-at(x-half))/(2*half);
 return {value:finite(fine),coarser:finite(full),difference:finite(Math.abs(fine-full))};
}
export function numericalIntegral(expression:string,a:number,b:number,intervals:number,ctx:CalcContext){
 if(!Number.isFinite(a)||!Number.isFinite(b)||Math.abs(a)>1e6||Math.abs(b)>1e6)throw Error('Use finite bounds within ±1,000,000.');
 if(!Number.isInteger(intervals)||intervals<4||intervals>2000||intervals%4!==0)throw Error('Choose a multiple of four from 4 to 2,000 intervals.');
 const fn=compileScientific(expression),at=(v:number)=>fn({...ctx,x:v});
 if(a===b){at(a);return {value:0,coarser:0,difference:0};}
 const simpson=(count:number)=>{const h=(b-a)/count;if(a+h===a||b-h===b)throw Error('The bounds are too close for the selected interval count.');let sum=at(a)+at(b),correction=0;for(let i=1;i<count;i++){const term=(i%2?4:2)*at(a+i*h)-correction,next=sum+term;correction=(next-sum)-term;sum=next;}return finite(sum*h/3);};
 const coarse=simpson(intervals/2),fine=simpson(intervals);
 return {value:fine,coarser:coarse,difference:finite(Math.abs(fine-coarse))};
}
