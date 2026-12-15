import { mkdir, writeFile } from 'node:fs/promises';
import { createCanvas, loadImage, GlobalFonts } from '@napi-rs/canvas';

const root = new URL('../', import.meta.url);
const ink = '#121123';
const violet = '#6242e9';

function gradient(c, x, y, first, last) {
  const fill = c.createLinearGradient(0, 0, x, y);
  fill.addColorStop(0, first);
  fill.addColorStop(1, last);
  return fill;
}
function rect(c, x, y, w, h, r, fill) {
  c.fillStyle = fill;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
}

function illustration(c) {
  function sheet(x, y, angle, paint) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.shadowColor = '#2c13793d';
    c.shadowOffsetY = 16;
    c.shadowBlur = 38;
    rect(c, 0, 0, 208, 264, 23, '#fff');
    c.shadowColor = 'transparent';
    paint();
    c.restore();
  }
  sheet(776, 198, -.29, () => {
    rect(c, 13, 13, 182, 238, 14, gradient(c, 120, 242, '#fddd77', '#ff884a'));
    for (let y = 45; y < 170; y += 26) rect(c, 32, y, 123, 10, 5, '#fff9');
  });
  sheet(960, 140, .32, () => {
    rect(c, 13, 13, 182, 238, 14, gradient(c, 85, 230, '#71e0ff', '#4175f8'));
    rect(c, 125, 40, 41, 41, 21, '#fff4be');
    c.beginPath();
    c.moveTo(13, 145);
    c.lineTo(70, 80);
    c.lineTo(133, 154);
    c.lineTo(162, 121);
    c.lineTo(195, 160);
    c.lineTo(195, 224);
    c.lineTo(13, 224);
    c.fillStyle = '#3153c8';
    c.fill();
  });
  sheet(862, 214, .058, () => {
    rect(c, 24, 25, 160, 12, 6, '#e5e2f6');
    rect(c, 24, 53, 104, 12, 6, '#e5e2f6');
    rect(c, -22, 91, 192, 95, 18, gradient(c, 118, 184, '#ff876c', '#ef294b'));
    c.fillStyle = '#fff';
    c.font = '62px "Card Bold"';
    c.fillText('PDF', 16, 161);
    rect(c, 24, 216, 160, 12, 6, '#e5e2f6');
  });
}

function titleLines(c, title) {
  const lines = [];
  for (const word of title.split(/\s+/)) {
    const i = lines.length - 1;
    const next = lines[i] + ' ' + word;
    if (i < 0 || c.measureText(next).width > 675) lines.push(word);
    else lines[i] = next;
  }
  return lines;
}

export async function generateSocialCards({seoPages, conversionGuides, socialCard}) {
  GlobalFonts.registerFromPath(new URL('public/fonts/NotoSans-Regular.ttf', root).pathname, 'Card Regular');
  GlobalFonts.registerFromPath(new URL('public/fonts/editing/NotoSans-Bold.ttf', root).pathname, 'Card Bold');
  const logo = await loadImage(new URL('public/brand/pdf-studio-lockup-light-v9.svg', root).pathname);
  const target = slug => new URL('public' + socialCard(slug), root);
  await mkdir(new URL('.', target('home')), {recursive: true});

  const background = createCanvas(1200, 630);
  const base = background.getContext('2d');
  base.fillStyle = gradient(base, 1200, 385, '#fcfbff', '#e6dfff');
  base.fillRect(0, 0, 1200, 630);
  const halo = base.createRadialGradient(964, 353, 12, 964, 353, 374);
  halo.addColorStop(0, '#9870ff9e');
  halo.addColorStop(1, '#9279ff00');
  base.fillStyle = halo;
  base.fillRect(0, 0, 1200, 630);
  base.drawImage(logo, 71, 56, 322, 80);
  illustration(base);

  const pages = [
    {slug:'home'}, ...seoPages,
    ...conversionGuides.map(g => ({...g, group:'Export guide'})),
    {slug:'image-studio', title:'Image tools in PDF Studio Lab', group:'Images'},
  ];
  for (const page of pages) {
    const canvas = createCanvas(1200, 630);
    const c = canvas.getContext('2d');
    c.drawImage(background, 0, 0);
    // Leave the lower 150px clear for social apps' title overlays.
    if (page.slug === 'home') {
      c.font = '91px "Card Bold"';
      c.fillStyle = ink;
      c.fillText('Your files.', 67, 256);
      c.fillStyle = violet;
      c.fillText('Your device.', 67, 361);
      c.font = '34px "Card Regular"';
      c.fillStyle = '#413958';
      c.fillText('Free tools for PDFs, images and more', 72, 445);
    } else {
      c.fillStyle = violet;
      c.font = '31px "Card Bold"';
      c.fillText(page.group, 72, 212, 675);
      c.fillStyle = ink;
      for (let size = 69; size >= 32; size--) {
        c.font = size + 'px "Card Bold"';
        const lines = titleLines(c, page.title);
        if (lines.length * size * 1.21 > 225 || lines.some(line => c.measureText(line).width > 675)) {
          if (size === 32) throw Error('Share title does not fit ' + page.slug);
          continue;
        }
        lines.forEach((line, i) => c.fillText(line, 69, 249 + size * (1 + i * 1.21)));
        break;
      }
    }
    await writeFile(target(page.slug), await canvas.encode('png'));
  }
}
