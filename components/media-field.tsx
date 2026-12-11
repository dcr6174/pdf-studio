import {useId} from 'react';
type Field={label:string;min:number;max:number;step:number;initial:number};
export function MediaField({field,value,onChange,disabled,numberStep}:{field:Field;value:string;onChange:(value:string)=>void;disabled:boolean;numberStep?:string}){
  const id=useId();
  return <div className="studio-media-field"><label htmlFor={id}>{field.label}</label>
    <input id={id} type="number" min={field.min} max={field.max} step={numberStep??field.step} required disabled={disabled} value={value} onChange={e=>onChange(e.target.value)}/>
    {field.min<field.max&&<input type="range" aria-label={field.label+' slider'} min={field.min} max={field.max} step={field.step} disabled={disabled} value={value===''?field.initial:Number(value)} onChange={e=>onChange(e.target.value)}/>}
  </div>;
}
