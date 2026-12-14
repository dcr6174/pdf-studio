import { encodeWav } from '../wav-audio';
import { makeWaveBands } from '../audio-waveform';
import { frameDimensions, openLocalVideo, processVideo, seek, type VideoSource } from '../video-frame-engine';
import { canvasBlob, type Task } from './engine';

async function audioOutput({ file, to, signal, progress }: Task) {
  signal.throwIfAborted();
  const decoder = new OfflineAudioContext(2, 1, 44100);
  const decoded = await decoder.decodeAudioData(await file.arrayBuffer()).catch(() => {
    throw Error('This audio could not be decoded in your browser.');
  });
  signal.throwIfAborted();
  const channels = decoded.numberOfChannels;
  if (decoded.duration > 180 || (channels !== 1 && channels !== 2))
    throw Error('Use mono or stereo audio up to three minutes.');
  progress(55);
  if (to === 'wav') {
    const samples = new Int16Array(decoded.length * channels);
    for (let c = 0; c < channels; c++) {
      const data = decoded.getChannelData(c);
      for (let i = 0; i < data.length; i++)
        samples[i * channels + c] = Math.max(-32768, Math.min(32767, Math.round(data[i] * 32768)));
    }
    return {
      blob: new Blob([encodeWav({ rate: decoded.sampleRate, channels, samples })], { type: 'audio/wav' }),
    };
  }
  const canvas = document.createElement('canvas');
  canvas.width = 1600;
  canvas.height = 500;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#18162f';
  ctx.fillRect(0, 0, 1600, 500);
  for (let c = 0; c < channels; c++) {
    const bands = makeWaveBands(decoded.getChannelData(c), 1520);
    const half = 210 / channels;
    ctx.fillStyle = c === 0 ? '#b4abff' : '#7be4ce';
    bands.forEach(({ min, max }, i) =>
      ctx.fillRect(
        40 + (i * 1520) / bands.length,
        40 + (2 * c + 1) * half - max * half,
        Math.ceil(1520 / bands.length),
        Math.max(1, (max - min) * half),
      ),
    );
  }
  return { blob: await canvasBlob(canvas, 'image/png') };
}

async function storyboard(source: VideoSource, { options, signal, progress }: Task) {
  const step = options.interval;
  const count = Math.ceil(source.info.duration / step);
  if (step < 1 || count > 60)
    throw Error(
      'Set a longer interval, at least ' +
        Math.ceil(source.info.duration / 60) +
        ' seconds, to fit 60 frames.',
    );
  const { PDFDocument, StandardFonts } = await import('pdf-lib');
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const canvas = document.createElement('canvas');
  const size = frameDimensions(source.info.width, source.info.height, 760, 600);
  canvas.width = size.width;
  canvas.height = size.height;
  const context = canvas.getContext('2d')!;
  try {
    for (let i = 0; i < count; i++) {
      await seek(source, i * step, signal);
      if (i % 6 === 0) {
        pdf
          .addPage([595, 842])
          .drawText('Video storyboard     /     ' + (Math.floor(i / 6) + 1) + ' of ' + Math.ceil(count / 6), {
            x: 32,
            y: 796,
            font,
            size: 16,
          });
      }
      context.drawImage(source.element, 0, 0, size.width, size.height);
      const image = await pdf.embedJpg(await (await canvasBlob(canvas, 'image/jpeg')).arrayBuffer());
      const page = pdf.getPage(Math.floor(i / 6));
      const box = image.scaleToFit(253, 200),
        x = 32 + (i % 2) * 276,
        y = 560 - Math.floor((i % 6) / 2) * 245;
      page.drawImage(image, { ...box, x: x + (253 - box.width) / 2, y: y + (200 - box.height) / 2 });
      page.drawText(source.element.currentTime.toFixed(2) + ' s', { x, y: y - 15, font, size: 10 });
      progress(Math.round(((i + 1) / count) * 95));
    }
    return {
      blob: new Blob([new Uint8Array(await pdf.save())], { type: 'application/pdf' }),
      note: count + ' frames across ' + pdf.getPageCount() + ' page(s)',
    };
  } finally {
    canvas.width = canvas.height = 0;
  }
}

export async function mediaOutput(task: Task) {
  const { from, to, file, options, signal, progress } = task;
  if (from === 'mp3' || from === 'wav') return audioOutput(task);
  const source = await openLocalVideo(file, signal);
  try {
    if (to === 'pdf') return await storyboard(source, task);
    const seconds = options.seconds;
    const duration = Math.min(options.gifDuration, source.info.duration - seconds);
    if (seconds < 0 || seconds >= source.info.duration || (to === 'gif' && duration < 0.1))
      throw Error('Choose a time within this ' + source.info.duration.toFixed(2) + ' second video.');
    const result = await processVideo(
      source,
      to === 'png' ? 'video-frame-capture' : 'video-to-gif',
      {
        time: String(seconds),
        start: String(seconds),
        duration: String(duration),
        fps: String(options.gifFps),
        width: String(options.gifWidth),
      },
      signal,
      (a, b) => progress(Math.round((a / b) * 98)),
    );
    if (!result.blob) throw Error('No video frames available.');
    return { blob: result.blob, note: result.summary };
  } finally {
    source.close();
  }
}
