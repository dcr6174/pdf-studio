export const SAMPLE_IDS='ST-014\nST-009\nST-032\nST-018\nST-021\nST-016\nST-027';
export const SAMPLE_ROOMS='Hall A | 2 x 3\nHall B | 2 x 2';
export const MAX_STUDENTS=500;

type Room={name:string;rows:number;cols:number};
export type Seat={code:string;row:number;column:number;student:string|null;reserved:boolean};
export type RoomPlan=Room&{seats:Seat[];assigned:number};
export type Plan={rooms:RoomPlan[];total:number;usable:number;vacant:number;reserved:number};

export function buildSeatingPlan(ids:string,roomsSource:string,spaced:boolean):Plan{
  if(ids.length>14_000||roomsSource.length>8000)throw Error('The input is too long.');
  const students=ids.split(/\r\n|[\n\r]/).map(line=>line.trim()).filter(Boolean);
  if(!students.length||students.length>MAX_STUDENTS)throw Error('Enter 1 to 500 student IDs, one per line.');
  const unique=new Set<string>();
  students.forEach((id,i)=>{
    if(!/^[A-Za-z0-9][A-Za-z0-9._-]{0,23}$/.test(id))throw Error('ID '+(i+1)+': use 1–24 letters, numbers, dots, underscores or hyphens; start with a letter or number.');
    const key=id.toUpperCase();
    if(unique.has(key))throw Error('ID '+(i+1)+' duplicates an earlier ID. Capitalization does not make an ID unique.');
    unique.add(key);
  });
  const specs=roomsSource.split(/\r\n|[\n\r]/).map(line=>line.trim()).filter(Boolean);
  if(!specs.length||specs.length>20)throw Error('Enter 1 to 20 rooms.');
  const labels=new Set<string>();
  const rooms=specs.map((spec,i):Room=>{
    const match=/^([^|]{1,60})\s*\|\s*(\d{1,2})\s*[x×]\s*(\d{1,2})$/i.exec(spec);
    if(!match||!match[1].trim())throw Error('Room '+(i+1)+': use a name, |, then rows x columns.');
    const name=match[1].trim(), rows=Number(match[2]), cols=Number(match[3]);
    if(/[\u0000-\u001f\u007f]/.test(name))throw Error('Room '+(i+1)+': remove tabs or other control characters.');
    if(rows<1||rows>20||cols<1||cols>12)throw Error('Room '+(i+1)+': use 1–20 rows and 1–12 columns.');
    const key=name.normalize('NFKC').toUpperCase();
    if(labels.has(key))throw Error('Room '+(i+1)+' duplicates an earlier room name.');
    labels.add(key);
    return {name,rows,cols};
  });
  const desks=rooms.reduce((sum,room)=>sum+room.rows*room.cols,0);
  if(desks>1000)throw Error('Use at most 1,000 desks per plan.');
  const usable=rooms.reduce((sum,room)=>sum+(spaced?Math.ceil(room.rows*room.cols/2):room.rows*room.cols),0);
  if(usable<students.length)throw Error('Need '+(students.length-usable)+' more usable '+(students.length-usable===1?'desk':'desks')+'. '+students.length+' IDs, '+usable+' usable desks. Add a room or change desk spacing.');
  let next=0;
  const result=rooms.map(room=>{
    let assigned=0;
    const seats=Array.from({length:room.rows*room.cols},(_,i):Seat=>{
      const row=Math.floor(i/room.cols)+1,column=i%room.cols+1;
      const reserved=spaced&&(row+column)%2===1;
      const student=!reserved&&next<students.length?students[next++]:null;
      if(student)assigned++;
      return {code:'R'+row+'-D'+column,row,column,student,reserved};
    });
    return {...room,seats,assigned};
  });
  return {rooms:result,total:students.length,usable,vacant:usable-students.length,reserved:desks-usable};
}
const quote=(value:string)=>{
  const safe=/^[=+\-@＝＋－＠]/u.test(value.trimStart())?"'"+value:value;
  return '"'+safe.replaceAll('"','""')+'"';
};
/** Defend spreadsheet apps from executing room labels as formulas. */
export function seatingCsv(plan:Plan){
  return '\uFEFFRoom,Seat,Row,Desk,Student ID,Status\r\n'+plan.rooms.flatMap(room=>room.seats.map(seat=>
    [quote(room.name),seat.code,seat.row,seat.column,quote(seat.student??''),seat.student?'Assigned':seat.reserved?'Reserved':'Vacant'].join(',')
  )).join('\r\n')+'\r\n';
}
