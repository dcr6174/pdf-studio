export const COFFEE_URL='https://buymeacoffee.com/dcr6174';
export const COFFEE_NUDGE_DELAY=15*60*1000;
export const COFFEE_NUDGE_STARTED='pdf-studio-coffee-session-start-v1';
export const COFFEE_NUDGE_SHOWN='pdf-studio-coffee-shown-v1';

export function coffeeVisitStarted(value:string|null,now:number){
 const parsed=Number(value);
 return parsed>0&&Number.isSafeInteger(parsed)&&parsed<=now?parsed:now;
}
