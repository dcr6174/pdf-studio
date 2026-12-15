type Crop = {x:number;y:number;width:number;height:number};

// The selection has already been clamped to the source bounds. Keep its center
// and fit the largest integer-pixel crop with the chosen aspect ratio.
export function fitBatchCropRatio(rect:Crop,ratio:number):Crop {
  const unit = ratio === 1 ? [1,1] : ratio === 4/3 ? [4,3] : ratio === 16/9 ? [16,9] : ratio === 3/4 ? [3,4] : ratio === 4/5 ? [4,5] : null;
  if (!unit) return rect;
  const step = Math.floor(Math.min(rect.width/unit[0],rect.height/unit[1]));
  if (step < 1) throw Error('This selection is too small for the chosen aspect ratio. Enlarge it or choose Free selection.');
  const width = step * unit[0], height = step * unit[1];
  return {x:rect.x+Math.floor((rect.width-width)/2),y:rect.y+Math.floor((rect.height-height)/2),width,height};
}
