declare module 'gifenc' {
 export function GIFEncoder():{writeFrame:(indices:Uint8Array,width:number,height:number,options:{palette:number[][];delay:number;repeat:number;dispose:number;transparent?:boolean;transparentIndex?:number})=>void;finish:()=>void;bytes:()=>Uint8Array;bytesView:()=>Uint8Array};
 export function quantize(data:Uint8Array|Uint8ClampedArray,colors:number):number[][];
 export function applyPalette(data:Uint8Array|Uint8ClampedArray,palette:number[][]):Uint8Array;
}
