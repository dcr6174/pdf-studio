/* global createFFmpegCore, importScripts */
// One worker and private MEMFS per job. Termination also interrupts synchronous codec calls.
const folder = '/vendor/transcode-0.12.10/';
const videoCodecs = {
  mp4: ['libx264', 'aac'],
  mov: ['libx264', 'aac'],
  mkv: ['libx264', 'aac'],
  webm: ['libvpx', 'libopus'],
  avi: ['mpeg4', 'libmp3lame'],
  flv: ['flv', 'aac'],
};
const audioCodecs = { mp3: 'libmp3lame', wav: 'pcm_s16le', m4a: 'aac', ogg: 'libvorbis', flac: 'flac' };
function check(valid, message) {
  if (!valid) throw Error(message);
}
async function load() {
  importScripts(folder + 'core.js');
  const r = await fetch(folder + 'core.bin');
  check(r.ok && r.body, 'Encoder unavailable. Reconnect and retry.');
  const wasmBinary = await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  return createFFmpegCore({ wasmBinary: new Uint8Array(wasmBinary) });
}
function inspect(core, path) {
  core.reset();
  core.ffprobe(
    '-v',
    'error',
    '-protocol_whitelist',
    'file',
    '-show_streams',
    '-show_format',
    '-of',
    'json',
    '-o',
    path + '.json',
    path,
  );
  check(
    core.FS.analyzePath(path + '.json').exists,
    'Cannot read the media tracks. Check the file or try another recording.',
  );
  const data = JSON.parse(core.FS.readFile(path + '.json', { encoding: 'utf8' }));
  return {
    video: data.streams.find((s) => s.codec_type === 'video' && !s.disposition?.attached_pic),
    audio: data.streams.filter((s) => s.codec_type === 'audio'),
    duration: +data.format.duration,
  };
}
function videoArgs(to, options, video, length) {
  const [encoder] = videoCodecs[to];
  const edge = options.maxEdge || Math.max(video.width, video.height);
  check(Number.isInteger(edge) && edge >= 2 && edge <= 8192, 'Choose a valid longest edge.');
  const long = 'min(' + edge + ',max(iw,ih))';
  const args = [
    '-c:v',
    encoder,
    '-pix_fmt',
    'yuv420p',
    '-vf',
    "scale='max(2,trunc(iw*" + long + "/max(iw,ih)/2)*2)':'max(2,trunc(ih*" + long + "/max(iw,ih)/2)*2)'",
  ];
  if (encoder === 'libx264') args.push('-preset', 'veryfast');
  if (to === 'webm') args.push('-deadline', 'realtime', '-cpu-used', '5');
  if (options.targetMiB) {
    const rate =
      Math.floor((options.targetMiB * 8192 * 0.96) / length) - (options.mute ? 0 : options.bitrate);
    check(rate >= 80, 'The size target is too small. Choose a larger target or trim the clip.');
    args.push('-b:v', Math.min(30000, rate) + 'k');
  } else if (encoder === 'libx264') args.push('-crf', String(options.crf));
  else if (to === 'webm') args.push('-crf', String(options.crf), '-b:v', '2M');
  else args.push('-q:v', String(Math.max(2, Math.round((options.crf - 12) / 2))));
  return args;
}
async function run({ file, from, to, options: o }) {
  postMessage({ progress: 3 });
  const core = await load();
  const input = 'input.' + from,
    output = 'output.' + to;
  core.FS.writeFile(input, new Uint8Array(await file.arrayBuffer()));
  const source = inspect(core, input);
  const video = videoCodecs[to],
    sound = !(video && o.mute);
  const track = source.audio[o.audioTrack - 1];
  check(!video || source.video, 'No readable video track. Choose an audio format or a different file.');
  check(
    !sound || track || (video && !source.audio.length),
    'Audio track unavailable. Choose another track or source.',
  );
  check(
    !source.video || source.video.width * source.video.height <= 4096 * 2160,
    'Use a video of 4K or smaller.',
  );
  const length = (o.end || source.duration) - o.start;
  check(
    Number.isFinite(source.duration) && source.duration > 0,
    'Missing duration. Export the original recording with timing metadata first.',
  );
  check(
    o.start >= 0 && length > 0 && (!o.end || o.end <= source.duration + 0.05),
    'Set the end after the start, within this recording.',
  );
  check(
    length <= (video ? 300 : 1800),
    'Trim the selection to at most ' + (video ? '5' : '30') + ' minutes.',
  );
  if (to === 'wav')
    check(
      length * track.channels * track.sample_rate * 2 < 96 * 1024 ** 2,
      'Trim the audio to keep the WAV under 96 MiB.',
    );
  const args = [
    '-v',
    'error',
    '-xerror',
    '-protocol_whitelist',
    'file',
    '-i',
    input,
    '-map_metadata',
    '-1',
    '-map_chapters',
    '-1',
  ];
  if (o.start) args.push('-ss', String(o.start));
  if (o.end) args.push('-t', String(length));
  if (video) args.push('-map', '0:' + source.video.index, ...videoArgs(to, o, source.video, length));
  else args.push('-vn');
  if (sound && track) {
    const codec = video ? video[1] : audioCodecs[to];
    args.push('-map', '0:' + track.index, '-c:a', codec);
    if (!['wav', 'flac'].includes(to)) args.push('-b:a', o.bitrate + 'k');
  } else args.push('-an');
  if (['mp4', 'm4a', 'mov'].includes(to)) args.push('-movflags', '+faststart');
  postMessage({ progress: 10 });
  core.setProgress(({ time }) => {
    if (time > 0) postMessage({ progress: 10 + Math.min(84, Math.floor((time / 1e6 / length) * 84)) });
  });
  core.reset();
  core.exec(...args, '-threads', '1', '-fs', '100663296', output);
  check(
    core.ret === 0,
    'This file could not be encoded. Try a shorter clip, another codec or a smaller resolution.',
  );
  const result = inspect(core, output);
  check(
    Boolean(result.video) === !!video && result.audio.length === Number(Boolean(sound && track)),
    'Output tracks do not match your selection. Try another format.',
  );
  check(
    Math.abs(result.duration - length) < Math.max(0.35, length * 0.005),
    'The export was cut short. Try a shorter clip or a smaller output.',
  );
  const bytes = core.FS.readFile(output);
  check(bytes.length < 96 * 1024 ** 2, 'Output too large. Trim the clip or reduce its resolution.');
  const audio = result.audio[0],
    v = result.video;
  const note = [
    result.duration.toFixed(2) + ' s',
    v && v.width + ' × ' + v.height + ' ' + v.codec_name.toUpperCase(),
    audio
      ? audio.codec_name.toUpperCase() + ' · ' + audio.sample_rate + ' Hz · ' + audio.channels + ' ch'
      : o.mute
        ? 'Muted'
        : 'Silent source',
    Math.round((bytes.length / file.size) * 100) + '% of original',
  ]
    .filter(Boolean)
    .join(' · ');
  postMessage({ bytes, note }, [bytes.buffer]);
}
self.onmessage = ({ data }) =>
  run(data).catch((error) =>
    postMessage({
      error:
        error instanceof Error && error.message.length < 150
          ? error.message
          : 'Conversion failed. Try a shorter file or a different format.',
    }),
  );
