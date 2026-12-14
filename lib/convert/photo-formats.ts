// Only include codecs with local reader/writer fixtures. IDs are canonical, not aliases.
export const imageFormats = {
  png: ['Images', 'PNG image', 'image/png'],
  jpg: ['Images', 'JPEG image', 'image/jpeg'],
  webp: ['Images', 'WebP image', 'image/webp'],
  gif: ['Images', 'GIF image', 'image/gif'],
  avif: ['Images', 'AV1 image', 'image/avif'],
  tiff: ['Images', 'TIFF image', 'image/tiff'],
  bmp: ['Images', 'Windows bitmap', 'image/bmp'],
  ico: ['Images', 'Windows icon', 'image/x-icon'],
  psd: ['Images', 'Photoshop composite', 'image/vnd.adobe.photoshop'],
  psb: ['Images', 'Large Photoshop composite', 'image/x-psb'],
  jxl: ['Images', 'JPEG XL', 'image/jxl'],
  jp2: ['Images', 'JPEG 2000', 'image/jp2'],
  j2k: ['Images', 'JPEG 2000 codestream', 'image/j2c'],
  exr: ['Images', 'OpenEXR image', 'image/x-exr'],
  hdr: ['Images', 'Radiance RGBE', 'image/vnd.radiance'],
  qoi: ['Images', 'Quite OK Image', 'image/qoi'],
  tga: ['Images', 'Targa bitmap', 'image/x-tga'],
  dds: ['Images', 'DirectDraw texture', 'image/vnd-ms.dds'],
  pcx: ['Images', 'PC Paintbrush', 'image/x-pcx'],
  dcx: ['Images', 'Multi-page PCX', 'image/x-dcx'],
  farbfeld: ['Images', 'Farbfeld pixels', 'image/x-farbfeld'],
  bigtiff: ['Images', 'BigTIFF image', 'image/x-bigtiff'],
  cin: ['Images', 'Cineon film scan', 'image/x-cineon'],
  dpx: ['Images', 'Digital film frame', 'image/x-dpx'],
  fits: ['Images', 'FITS image', 'image/fits'],
  fl32: ['Images', 'Float image', 'image/x-fl32'],
  pam: ['Images', 'Portable arbitrary map', 'image/x-portable-arbitrarymap'],
  pbm: ['Images', 'Black and white bitmap', 'image/x-portable-bitmap'],
  ppm: ['Images', 'Portable pixmap', 'image/x-portable-pixmap'],
  pgm: ['Images', 'Portable graymap', 'image/x-portable-graymap'],
  pfm: ['Images', 'Portable float map', 'image/x-portable-floatmap'],
  phm: ['Images', 'Portable half-float map', 'image/x-portable-halfmap'],
  art: ['Images', 'PFS monochrome bitmap', 'image/x-pfs-art'],
  avs: ['Images', 'AVS X image', 'image/x-avs'],
  aai: ['Images', 'AAI raster', 'image/x-aai'],
  miff: ['Images', 'Magick image', 'image/x-miff'],
  ras: ['Images', 'Sun raster', 'image/x-sun-raster'],
  sgi: ['Images', 'Silicon Graphics image', 'image/sgi'],
  xbm: ['Images', 'X bitmap', 'image/x-xbitmap'],
  xpm: ['Images', 'X pixmap', 'image/x-xpixmap'],
  jng: ['Images', 'JPEG network graphics', 'image/x-jng'],
  otb: ['Images', 'Over-the-air bitmap', 'image/x-otb'],
  pict: ['Images', 'Apple PICT', 'image/x-pict'],
  wbmp: ['Images', 'Wireless bitmap', 'image/vnd.wap.wbmp'],
  mtv: ['Images', 'MTV ray tracer image', 'image/x-mtv'],
  sixel: ['Images', 'Sixel graphics', 'image/x-sixel'],
  palm: ['Images', 'Palm bitmap', 'image/x-palm'],
  apng: ['Images', 'Animated PNG', 'image/apng'],
  kra: ['Images', 'Krita project', 'application/x-krita'],
  ora: ['Images', 'OpenRaster project', 'image/openraster'],
  icns: ['Images', 'Apple icon', 'image/icns'],
  cur: ['Images', 'Windows cursor', 'image/x-win-bitmap'],
  ani: ['Images', 'Animated cursor', 'application/x-navi-animation'],
  mpo: ['Images', 'Multi-picture JPEG', 'image/mpo'],
  mng: ['Images', 'Multiple-image network graphics', 'video/x-mng'],
  sf3: ['Images', 'SF3 image', 'image/x-sf3'],
  tim: ['Images', 'PlayStation TIM texture', 'image/x-tim'],
  pix: ['Images', 'Alias PIX bitmap', 'image/x-alias'],
  cut: ['Images', 'Dr. Halo bitmap', 'image/x-dr-halo'],
  rgf: ['Images', 'EV3 robot graphic', 'image/x-rgf'],
  hrz: ['Images', 'SSTV radio image', 'image/x-hrz'],
  macpaint: ['Images', 'MacPaint bitmap', 'image/x-macpaint'],
  scr: ['Images', 'ZX Spectrum screen', 'image/x-zx-spectrum'],
  ipl: ['Images', 'IPL image', 'image/x-ipl'],
} as const;

export type Photo = keyof typeof imageFormats;
export const photos = Object.keys(imageFormats) as Photo[];
export const isPhoto = (key: string): key is Photo => Object.hasOwn(imageFormats, key);
export const basic = (key: string) => ['png', 'webp', 'jpg'].includes(key);
export const writers: Photo[] = [
  'png',
  'jpg',
  'webp',
  'avif',
  'tiff',
  'bmp',
  'gif',
  'ico',
  'cur',
  'hrz',
  'psd',
  'jxl',
  'jp2',
  'j2k',
  'exr',
  'hdr',
  'qoi',
  'tga',
  'dds',
  'pcx',
  'dcx',
  'farbfeld',
  'bigtiff',
  'cin',
  'fits',
  'fl32',
  'pam',
  'pbm',
  'ppm',
  'pgm',
  'pfm',
  'phm',
  'art',
  'avs',
  'aai',
  'psb',
];
export const usesImageCodec = (from: string, to: string) =>
  isPhoto(from) && isPhoto(to) && (!basic(from) || !basic(to));
export const isStack = (key: string) =>
  [
    'apng',
    'kra',
    'ora',
    'icns',
    'ani',
    'mpo',
    'mng',
    'cur',
    'miff',
    'dcx',
    'psb',
    'psd',
    'ico',
    'gif',
    'tiff',
    'bigtiff',
    'avif',
    'fits',
    'jxl',
    'dds',
  ].includes(key);
export const keepsAlpha = (key: string) =>
  ['png', 'webp', 'tiff', 'bigtiff', 'avif', 'qoi', 'farbfeld', 'pam', 'tga', 'jxl', 'ico', 'cur'].includes(
    key,
  );
export const isMono = (key: string) => ['pbm', 'art'].includes(key);
export const codecName = (id: Photo) =>
  (
    ({
      jpg: 'JPEG',
      bigtiff: 'TIFF64',
      kra: 'PNG',
      ora: 'PNG',
      icns: 'PNG',
      apng: 'PNG',
      ani: 'ICO',
      cur: 'ICO',
      mpo: 'JPEG',
      macpaint: 'MAC',
    }) as Partial<Record<Photo, string>>
  )[id] || id.toUpperCase();
export const aliases: Record<string, string> = {
  jpeg: 'jpg',
  jpe: 'jpg',
  mac: 'macpaint',
  pntg: 'macpaint',
  tif: 'tiff',
  btf: 'bigtiff',
  tf8: 'bigtiff',
  icb: 'tga',
  ff: 'farbfeld',
  sun: 'ras',
  pict2: 'pict',
  pct: 'pict',
};

// Prefer distinctive signatures. Headerless legacy formats also require their extension and structure.
export function detectPhoto(bytes: Uint8Array, ext: string | undefined, total: number): Photo | undefined {
  if (bytes.length < 8) return;
  const ascii = (at: number, n: number) => String.fromCharCode(...bytes.subarray(at, at + n));
  const sig = ascii(0, 32);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (sig.startsWith('\x89PNG\r\n\x1a\n')) {
    let animated = false,
      frame = false;
    for (let i = 8; i + 8 <= bytes.length; i += 12 + view.getUint32(i)) {
      const tag = ascii(i + 4, 4);
      if (tag === 'acTL') animated = true;
      if (tag === 'fcTL') frame = true;
      if (tag === 'IDAT') {
        if (animated && !frame) throw Error('Choose an APNG whose first frame is the default image.');
        if (animated) return 'apng';
        break;
      }
    }
  }
  if (sig.startsWith('\xff\xd8\xff') && ext === 'mpo') {
    for (let i = 2; i + 8 <= bytes.length && bytes[i] === 255; i += 2 + view.getUint16(i + 2)) {
      if (bytes[i + 1] === 218) break;
      if (bytes[i + 1] === 226 && ascii(i + 4, 4) === 'MPF\0') return 'mpo';
    }
  }
  if (sig.startsWith('RIFF') && ascii(8, 4) === 'ACON') return 'ani';
  if (sig.startsWith('icns') && view.getUint32(4) === total) return 'icns';
  if (sig.startsWith('\0\0\x02\0') && view.getUint16(4, true) > 0 && ext === 'cur') return 'cur';
  if (sig.startsWith('\x8aMNG\r\n\x1a\n')) return 'mng';
  if (sig.startsWith('\x81SF3\0\xe0\xd0\r\n\n')) return 'sf3';
  if (
    ext === 'pix' &&
    bytes.length > 10 &&
    view.getUint16(0) > 0 &&
    view.getUint16(2) > 0 &&
    [8, 24].includes(view.getUint16(8))
  )
    return 'pix';
  if (ext === 'tim' && view.getUint32(0, true) === 16 && view.getUint32(4, true) < 16) return 'tim';
  if (
    ext === 'cut' &&
    view.getUint16(0, true) &&
    view.getUint16(2, true) &&
    view.getUint16(4, true) === 0 &&
    view.getUint16(6, true) <= total - 8
  )
    return 'cut';
  if (ext === 'rgf' && bytes[0] && bytes[1] && Math.ceil(bytes[0] / 8) * bytes[1] + 2 === total) return 'rgf';
  if (ext === 'hrz' && total === 184320 && bytes.every((v) => v < 64)) return 'hrz';
  if (ext === 'macpaint' && total > 512 && view.getUint32(0) <= 3) return 'macpaint';
  if (ext === 'scr' && total === 6912 && !sig.startsWith('MZ')) return 'scr';
  if (ascii(4, 8) === 'ftypavif') return 'avif';
  if (sig.startsWith('GIF87a') || sig.startsWith('GIF89a')) return 'gif';
  if (sig.startsWith('II*\0') || sig.startsWith('MM\0*')) return 'tiff';
  if (sig.startsWith('II+\0') || sig.startsWith('MM\0+')) return 'bigtiff';
  if (sig.startsWith('BM') && bytes.length >= 26) return 'bmp';
  if (sig.startsWith('\0\0\x01\0') && view.getUint16(4, true) > 0 && ext === 'ico') return 'ico';
  if (sig.startsWith('8BPS\0\x01')) return 'psd';
  if (sig.startsWith('8BPS\0\x02')) return 'psb';
  if (sig.startsWith('\xff\x0a') || ascii(4, 8) === 'JXL \r\n\x87\n') return 'jxl';
  if (ascii(4, 8) === 'jP  \r\n\x87\n') return 'jp2';
  if (view.getUint32(0) === 0xff4fff51) return 'j2k';
  if (view.getUint32(0) === 0x762f3101) return 'exr';
  if (sig.startsWith('#?RADIANCE') || sig.startsWith('#?RGBE')) return 'hdr';
  if (sig.startsWith('qoif')) return 'qoi';
  if (sig.startsWith('DDS ') && view.getUint32(4, true) === 124) return 'dds';
  if (bytes[0] === 10 && bytes[1] <= 5 && bytes[2] === 1 && [1, 2, 4, 8].includes(bytes[3]) && total >= 128)
    return 'pcx';
  if (view.getUint32(0) === 0xb168de3a) return 'dcx';
  if (sig.startsWith('farbfeld')) return 'farbfeld';
  if ([0x802a5fd7, 0xd75f2a80].includes(view.getUint32(0))) return 'cin';
  if (sig.startsWith('SDPX') || sig.startsWith('XPDS')) return 'dpx';
  if (sig.startsWith('SIMPLE  =')) return 'fits';
  if (sig.startsWith('FL32')) return 'fl32';
  if (/^P[1-7FfHh]\s/.test(sig)) {
    const maps: Record<string, Photo> = {
      '1': 'pbm',
      '2': 'pgm',
      '3': 'ppm',
      '4': 'pbm',
      '5': 'pgm',
      '6': 'ppm',
      '7': 'pam',
      F: 'pfm',
      H: 'phm',
    };
    const match = maps[sig[1].toUpperCase()];
    if (ext === match || !ext) return match;
  }
  if (sig.startsWith('id=ImageMagick')) return 'miff';
  if (view.getUint32(0) === 0x59a66a95) return 'ras';
  if (view.getUint16(0) === 0x01da && bytes[2] <= 1 && total > 512) return 'sgi';
  if (sig.startsWith('#define ') && ext === 'xbm') return 'xbm';
  if (sig.startsWith('/* XPM */')) return 'xpm';
  if (sig.startsWith('\x8bJNG\r\n\x1a\n')) return 'jng';
  if (sig.startsWith('iiii') && ext === 'ipl') return 'ipl';
  if (ext === 'sixel' && sig.startsWith('\x1bP')) return 'sixel';
  if (ext === 'mtv' && /^\d+ \d+\n/.test(sig)) return 'mtv';
  if (ext === 'pict' && bytes.length > 524 && bytes.subarray(0, 512).every((n) => n === 0)) return 'pict';
  if (
    ext === 'tga' &&
    bytes.length >= 18 &&
    bytes[1] <= 1 &&
    [1, 2, 3, 9, 10, 11].includes(bytes[2]) &&
    [8, 15, 16, 24, 32].includes(bytes[16])
  )
    return 'tga';
  if (ext === 'otb' && [0, 16].includes(bytes[0]) && [bytes[3], bytes[5]].includes(1)) return 'otb';
  if (ext === 'wbmp' && view.getUint16(0) === 0) return 'wbmp';
  if (ext === 'palm' && bytes.length > 16 && [1, 2, 4, 8, 16].includes(bytes[8])) return 'palm';
  if (ext === 'art' && view.getUint16(0) === 0 && view.getUint16(4) === 0) return 'art';
  if (ext === 'aai' || ext === 'avs') {
    const le = ext === 'aai';
    if (view.getUint32(0, le) * view.getUint32(4, le) * 4 + 8 === total) return ext;
  }
}
