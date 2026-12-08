export const indiaCalculatorSlugs = ['sip-calculator','emi-calculator','gst-inclusive','gst-exclusive'] as const;
export type IndiaCalculatorSlug = typeof indiaCalculatorSlugs[number];
export function isIndiaCalculator(slug:string):slug is IndiaCalculatorSlug {
 return (indiaCalculatorSlugs as readonly string[]).includes(slug);
}

const groupedNumber = /^(?:(?:\d+|\d{1,3}(?:,\d{3})+|\d{1,2}(?:,\d\d)+,\d{3})(?:\.\d{0,2})?|\.\d{1,2})$/;
export function calculatorValue(raw:string,min:number,max:number,whole=false){
 const input=raw.trim();
 if(!input)return {message:'Enter a value.'};
 if(!groupedNumber.test(input))return {message:'Use digits and up to two decimal places.'};
 const n=Number(input.replace(/,/g,''));
 if(!Number.isFinite(n)||n<min||n>max)return {message:`Enter a value from ${min.toLocaleString('en-IN')} to ${max.toLocaleString('en-IN')}.`};
 if(whole&&!Number.isInteger(n))return {message:'Use a whole number of months.'};
 return {n};
}

const cents=(value:number)=>Math.round((value+Number.EPSILON*Math.abs(value))*100);
export const inr = new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',minimumFractionDigits:2,maximumFractionDigits:2});
const maxMoney=Number.MAX_SAFE_INTEGER/100;
type Row={name:string;value:number};
export type CalculatorBreakdown={name:string;value:number;rows:Row[];share?:number};
export function calculatorBreakdown(slug:IndiaCalculatorSlug,amount:number,months:number,engineResult:string):CalculatorBreakdown{
 const result=Number(engineResult);
 if(!Number.isFinite(result)||Math.abs(result)>maxMoney)throw Error('This estimate is too large. Lower the amount, rate, or term.');
 if(slug==='sip-calculator'||slug==='emi-calculator'){
  const isSip=slug==='sip-calculator';
  // Totals use the unrounded monthly engine result. Present all amounts in paise.
  const total=isSip?result:result*months,base=isSip?amount*months:amount;
  if(total>maxMoney||base>maxMoney)throw Error('This estimate is too large. Lower the amount, rate, or term.');
  const totalCents=cents(total),baseCents=cents(base),extraCents=Math.max(0,totalCents-baseCents);
  return {name:isSip?'Estimated future value':'Estimated monthly EMI',value:isSip?totalCents/100:cents(result)/100,
   rows:[{name:isSip?'Amount invested':'Loan principal',value:baseCents/100},{name:isSip?'Estimated growth':'Total interest',value:extraCents/100},{name:isSip?'Future value':'Total repayment',value:totalCents/100}],
   share:totalCents>0?baseCents/totalCents:undefined};
 }
 const base=slug==='gst-inclusive'?amount:result,total=slug==='gst-inclusive'?result:amount;
 const baseCents=cents(base),totalCents=cents(total);
 return {name:slug==='gst-inclusive'?'Price including GST':'Price before GST',value:(slug==='gst-inclusive'?totalCents:baseCents)/100,
  rows:[{name:'Price before GST',value:baseCents/100},{name:'GST amount',value:(totalCents-baseCents)/100},{name:'Price including GST',value:totalCents/100}]};
}
