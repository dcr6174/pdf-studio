const uintRange=2**32;
const uintSample=()=>crypto.getRandomValues(new Uint32Array(1))[0];

function boundedInteger(input:string,min:number,max:number,label:string){
 const text=input.trim();
 if(!/^-?\d{1,3}$/.test(text)||Number(text)<min||Number(text)>max)throw new Error(label+' must be a whole number from '+min+' to '+max+'.');
 return Number(text);
}

export function diceSettings(count:string,sides:string,modifier:string){
 return {count:boundedInteger(count,1,20,'Dice count'),sides:boundedInteger(sides,2,100,'Sides'),modifier:boundedInteger(modifier, -99,99,'Modifier')};
}

function unbiasedFace(sides:number,random:()=>number){
 const limit=uintRange-uintRange%sides;
 for(let tries=0;tries<32;tries++){
  const word=random();
  if(!Number.isInteger(word)||word<0||word>=uintRange)throw new Error('The browser could not generate a valid roll.');
  if(word<limit)return word%sides+1;
 }
 throw new Error('The browser could not finish this roll. Try again.');
}

export function rollTabletop(count:string,sides:string,modifier:string,random=uintSample){
 const values=diceSettings(count,sides,modifier);
 const faces=Array.from({length:values.count},()=>unbiasedFace(values.sides,random));
 const subtotal=faces.reduce((acc,face)=>acc+face,0);
 const total=subtotal+values.modifier;
 return {notation:values.count+'d'+values.sides+(values.modifier>0?' + '+values.modifier:values.modifier<0?' − '+Math.abs(values.modifier):''),faces,subtotal,total,modifier:values.modifier};
}

export function flipTabletopCoin(random=uintSample){
 return unbiasedFace(2,random)===1?'Heads':'Tails';
}
