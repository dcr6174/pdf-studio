export const maxCountdownMs=5_999_000;

export function countdownDuration(minutes:string,seconds:string){
 if(!/^\d{1,2}$/.test(minutes)||!/^\d{1,2}$/.test(seconds)||Number(seconds)>59)throw Error('Enter 0–99 minutes and 0–59 seconds.');
 const milliseconds=(Number(minutes)*60+Number(seconds))*1000;
 if(milliseconds<1000||milliseconds>maxCountdownMs)throw Error('Set a duration from 1 second to 99 minutes 59 seconds.');
 return milliseconds;
}
export function remainingCountdown(deadline:number,now:number){
 return Math.min(maxCountdownMs,Math.max(0,deadline-now));
}
export function formatCountdown(milliseconds:number){
 const seconds=Math.ceil(Math.min(maxCountdownMs,Math.max(0,milliseconds))/1000);
 return String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
}
