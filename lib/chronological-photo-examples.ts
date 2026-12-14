const sampleJpegs=['/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAgADADASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAX/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFgEBAQEAAAAAAAAAAAAAAAAAAAQH/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEQMRAD8AlgJGngAAAAAAAAAP/9k=', '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAgADADASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAX/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAAb/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCQAvUUAAAAAAAAAA//2Q==', '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAgADADASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAT/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFgEBAQEAAAAAAAAAAAAAAAAAAAUG/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEQMRAD8AvAZRJAAAAAAAAAAf/9k='] as const;
function jpeg(index:number,capture?:string){
  const image=Uint8Array.from(atob(sampleJpegs[index]),c=>c.charCodeAt(0));
  if(!capture)return image;
  const tiff=new Uint8Array(64);
  const d=new DataView(tiff.buffer);
  tiff[0]=0x49;tiff[1]=0x49;d.setUint16(2,42,true);d.setUint32(4,8,true);
  d.setUint16(8,1,true);d.setUint16(10,0x8769,true);d.setUint16(12,4,true);d.setUint32(14,1,true);d.setUint32(18,26,true);
  d.setUint16(26,1,true);d.setUint16(28,0x9003,true);d.setUint16(30,2,true);d.setUint32(32,20,true);d.setUint32(36,44,true);
  tiff.set(new TextEncoder().encode(capture),44);
  const app1=Uint8Array.from([0xff,0xe1,0,72,69,120,105,102,0,0]);
  const result=new Uint8Array(image.length+app1.length+tiff.length);
  result.set(image.subarray(0,2),0);result.set(app1,2);result.set(tiff,12);result.set(image.subarray(2),76);
  return result;
}
export function photoExample(kind:'order'|'missing'){
  const file=(index:number,name:string,when?:string)=>new File([jpeg(index,when)],name,{type:'image/jpeg',lastModified:0});
  return kind==='order'?[file(0,'IMG_0001.jpg','2026:11:18 15:00:00'),file(1,'IMG_0001.jpg','2026:11:18 09:04:00'),file(2,'Trail.jpg','2026:11:18 09:04:00')]:
    [file(0,'Forwarded-photo.jpg'),file(1,'Garden.jpg','2026:11:18 10:15:00')];
}
