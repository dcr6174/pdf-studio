export const inks={Iris:'#5639bd',Ocean:'#145ab2',Pine:'#076655',Graphite:'#273349',Berry:'#a42a59'};

export async function readLogo(file:File){
 if(file.size>3*1024*1024||!['image/jpeg','image/png'].includes(file.type))throw Error('Choose a PNG or JPEG logo up to 3 MB.');
 const image=await createImageBitmap(file);
 try{
  const canvas=document.createElement('canvas'),ratio=Math.min(1,520/image.width,260/image.height);
  canvas.width=Math.max(1,Math.round(image.width*ratio));canvas.height=Math.max(1,Math.round(image.height*ratio));
  const ctx=canvas.getContext('2d');
  if(!ctx)throw Error('Could not read this image.');
  ctx.drawImage(image,0,0,canvas.width,canvas.height);
  return canvas.toDataURL('image/png');
 }finally{image.close();}
}
