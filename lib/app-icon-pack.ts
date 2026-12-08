import {placeImage} from './design-canvas';

export type IconPack = 'both' | 'ios' | 'android';
export type IconArtwork = {source:CanvasImageSource;width:number;height:number};
export type IconOptions = {pack:IconPack;color:string;padding:number};
export type IconKind = 'flat' | 'foreground';
const adaptiveXML = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/pdf_studio_launcher_background" />
    <foreground android:drawable="@mipmap/ic_launcher_foreground" />
</adaptive-icon>
`;

export const densities = [['mdpi',48,108],['hdpi',72,162],['xhdpi',96,216],['xxhdpi',144,324],['xxxhdpi',192,432]] as const;
export const defaultIconOptions:IconOptions={pack:'both',color:'#253766',padding:16};
export function iconColor(value:string):string{
 if(!/^#[0-9a-f]{6}$/i.test(value))throw Error('Choose a valid background color.');
 return value.toUpperCase();
}
export function iconGeometry(width:number,height:number,size:number,padding:number,kind:IconKind){
 if(![width,height,size,padding].every(Number.isFinite)||width<=0||height<=0||size<=0||padding<6||padding>32)throw Error('Invalid icon dimensions or padding.');
 const fraction=kind==='foreground'?(66/108)*(1-padding/100):1-2*padding/100;
 const side=size*fraction, offset=(size-side)/2;
 const b=placeImage(width,height,side,side,'contain');return {...b,x:b.x+offset,y:b.y+offset};
}
export function paintIcon(canvas:HTMLCanvasElement,art:IconArtwork,size:number,options:IconOptions,kind:IconKind='flat'){
 const color=iconColor(options.color);
 canvas.width=size;canvas.height=size;
 const c=canvas.getContext('2d',{alpha:kind==='foreground'});if(!c)throw Error('This browser could not open an image canvas.');
 c.clearRect(0,0,size,size);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
 if(kind==='flat'){c.fillStyle=color;c.fillRect(0,0,size,size);}
 const b=iconGeometry(art.width,art.height,size,options.padding,kind);
 c.drawImage(art.source,b.x,b.y,b.width,b.height);
}
export async function exportIconPack(options:IconOptions,render:(size:number,kind:IconKind)=>Promise<Blob>,signal?:AbortSignal){
 const color=iconColor(options.color);
 if(!['both','ios','android'].includes(options.pack))throw Error('Choose which platform to export.');
 signal?.throwIfAborted();
 const {default:JSZip}=await import('jszip'),zip=new JSZip();
 async function add(path:string,size:number,kind:IconKind){signal?.throwIfAborted();const png=await render(size,kind);signal?.throwIfAborted();if(png.type!=='image/png'||!png.size)throw Error('PNG export failed.');zip.file(path,await png.arrayBuffer());}
 if(options.pack!=='android'){
  const path='iOS/Assets.xcassets/AppIcon.appiconset/';
  await add(path+'AppIcon.png',1024,'flat');
  zip.file(path+'Contents.json',JSON.stringify({images:[{filename:'AppIcon.png',idiom:'universal',platform:'ios',size:'1024x1024'}],info:{author:'xcode',version:1}},null,2)+'\n');
 }
 if(options.pack!=='ios'){
  const path='Android/res/';
  for(const [density,classic,adaptive] of densities){
   await add(path+`mipmap-${density}/ic_launcher.png`,classic,'flat');
   await add(path+`mipmap-${density}/ic_launcher_foreground.png`,adaptive,'foreground');
  }
  zip.file(path+'mipmap-anydpi-v26/ic_launcher.xml',adaptiveXML);
  zip.file(path+'values/pdf_studio_launcher_colors.xml',`<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="pdf_studio_launcher_background">${color}</color>\n</resources>\n`);
 }
 zip.file('README.txt',`PDF Studio App Icon Generator\n\n`+
  (options.pack!=='android'? `iOS\nCopy AppIcon.appiconset into your project's existing Assets.xcassets after backing up your old set. Select AppIcon as the app icon asset and review it in Xcode. The pack contains one opaque 1024px universal icon, not Icon Composer layers.\n\n`:'')+
  (options.pack!=='ios'? `Android\nBack up existing resources and merge the files under Android/res into app/src/main/res. Set android:icon="@mipmap/ic_launcher" in the application manifest. Review any separate roundIcon setting; point it at this same resource if appropriate for your app. Android 8+ can mask the separate foreground and solid background; older devices use the flat PNG. Themed monochrome resources are not included.\n\n`:'')+
  `The ZIP contains assets, not a buildable app. Preview in your own project and test on devices before release.\n`);
 const bundle=await zip.generateAsync({type:'uint8array'});
 signal?.throwIfAborted();
 return new Blob([new Uint8Array(bundle)],{type:'application/zip'});
}
