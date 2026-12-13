/** Gregorian date-only arithmetic. Local timezone is used only to suggest today's date, not for differences. */
export type CalendarDate = {year:number; month:number; day:number};
export type LeapBirthday = 'feb-28' | 'mar-1';
const dayMs=86400000;
function leap(y:number) { return y%4===0 && (y%100!==0 || y%400===0); }
function daysInMonth(y:number,m:number) {
 return m===2 ? (leap(y)?29:28) : m===4||m===6||m===9||m===11 ? 30 : 31;
}
export function readAgeDate(value:string):CalendarDate|null {
 const match=/^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
 if(!match)return null;
 const year=Number(match[1]),month=Number(match[2]),day=Number(match[3]);
 return year>=1&&month>=1&&month<=12&&day>=1&&day<=daysInMonth(year,month)?{year,month,day}:null;
}
export function ageIso(d:CalendarDate) {
 return [String(d.year).padStart(4,'0'),String(d.month).padStart(2,'0'),String(d.day).padStart(2,'0')].join('-');
}
function serial(d:CalendarDate) {
 const date=new Date(0);
 date.setUTCFullYear(d.year,d.month-1,d.day);
 return date.getTime()/dayMs;
}
function birthday(d:CalendarDate,y:number,rule:LeapBirthday):CalendarDate {
 if(d.month===2&&d.day===29&&!leap(y)) return {year:y,month:rule==='feb-28'?2:3,day:rule==='feb-28'?28:1};
 return {...d,year:y};
}
function addMonths(d:CalendarDate,n:number):CalendarDate {
 const index=d.year*12+d.month-1+n,year=Math.floor(index/12),month=index%12+1;
 return {year,month,day:Math.min(d.day,daysInMonth(year,month))};
}
export function localAgeToday(now=new Date()) {
 return ageIso({year:now.getFullYear(),month:now.getMonth()+1,day:now.getDate()});
}
export function calculateAge(birthInput:string,asOfInput:string,rule:LeapBirthday='feb-28') {
 const birth=readAgeDate(birthInput),asOf=readAgeDate(asOfInput);
 if(!birth||!asOf)throw new Error('Enter both valid calendar dates.');
 if(rule!=='feb-28'&&rule!=='mar-1')throw new Error('Choose a leap-day birthday rule.');
 const after=serial(asOf),before=serial(birth);
 if(after<before)throw new Error('The date to check must be on or after the birth date.');
 const birthdayThisYear=birthday(birth,asOf.year,rule),thisYear=serial(birthdayThisYear);
 const birthdayToday=after===thisYear;
 const years=asOf.year-birth.year-Number(after<thisYear);
 const last=birthday(birth,birth.year+years,rule);
 let months=0;
 while(months<11&&serial(addMonths(last,months+1))<=after)months++;
 const days=after-serial(addMonths(last,months));
 const nextYear=asOf.year+Number(after>thisYear);
 const next=nextYear<=9999?birthday(birth,nextYear,rule):null;
 return {years,months,days,totalDays:after-before,birthdayToday,next:next?ageIso(next):null,
  untilBirthday:next?serial(next)-after:null,nextAge:next?nextYear-birth.year:null};
}
