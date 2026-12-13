import { memo } from 'react';

// The panorama is a deterministic vector illustration. Reuse a handful of
// tree silhouettes so the ridgeline stays sharp even on high density screens.
function noise(n: number) {
  const v = Math.sin(n * 17.028 + 16) * 46271.23;
  return v - Math.floor(v);
}
function fir(seed: number) {
  let d = 'M0 0 L-1 -100';
  for (const side of [-1, 1]) {
    d += 'M0 -100';
    for (let j = 1; j <= 26; j++) {
      const h = j * 3.45 - 100;
      const w = side * (0.6 + j * 0.71) * (0.6 + 0.55 * noise(seed + j + side));
      d +=
        'L' +
        w.toFixed(1) +
        ' ' +
        (h + 2).toFixed(1) +
        'l' +
        (-w * 0.25).toFixed(1) +
        ' -3L' +
        (w * 0.41).toFixed(1) +
        ' ' +
        (h - 3).toFixed(1);
    }
    d += 'L0 -8Z';
  }
  return d + 'M-1.6 0L0 -96L1.6 0Z';
}
function ridge(points: number[], seed: number) {
  let d = 'M0 470';
  for (let i = 0; i <= 300; i++) {
    const pos = ((points.length - 1) * i) / 300,
      at = Math.floor(pos);
    const h = points[at] + ((points[at + 1] ?? 0) - points[at]) * (pos - at);
    d += 'L' + i * 4 + ' ' + (h + 4 * Math.sin(i * 0.55 + seed) + noise(i + seed) * 4).toFixed(1);
  }
  return d + 'V470Z';
}
export const Panorama = memo(function Panorama() {
  return (
    <svg className="rr-panorama" aria-hidden="true" viewBox="0 0 1200 450" preserveAspectRatio="none">
      <defs>
        <linearGradient id="rr-sky" x2="0" y2="1">
          <stop stopColor="#f8f4e8" />
          <stop offset=".64" stopColor="#fff3d9" />
          <stop offset="1" stopColor="#f0cb92" />
        </linearGradient>
        <linearGradient id="rr-lake" x2="0" y2="1">
          <stop stopColor="#f8dfab" />
          <stop offset=".26" stopColor="#f7e5bf" />
          <stop offset="1" stopColor="#87aea0" />
        </linearGradient>
        <linearGradient id="rr-sun" x2="0" y2="1">
          <stop stopColor="#efb75e" />
          <stop offset="1" stopColor="#ffe0a0" />
        </linearGradient>
        <linearGradient id="rr-haze" x2="0" y2="1">
          <stop stopColor="#f9f4e6" stopOpacity="0" />
          <stop offset="1" stopColor="#ffedc9" stopOpacity=".85" />
        </linearGradient>
        <filter id="rr-grain">
          <feTurbulence type="fractalNoise" baseFrequency=".6" numOctaves="3" stitchTiles="stitch" />
        </filter>
        {[1, 2, 3].map((n) => (
          <path key={n} id={'rr-pine' + n} d={fir(n * 8)} />
        ))}
        <path id="rr-bird" d="M-13 -4Q-6 -5 0 1Q5 -6 14 -6Q4 -3 0 4Q-7 -2 -13 -4Z" />
      </defs>
      <path d="M0 0H1200V450H0Z" fill="url(#rr-sky)" />
      <circle cx="179" cy="168" r="77" fill="#ffdb93" opacity=".16" />
      <circle cx="179" cy="168" r="53" fill="url(#rr-sun)" />
      <g fill="#fffaf0" opacity=".7">
        <path d="M45 167Q107 165 132 161Q176 161 196 166L250 169H45ZM152 180Q220 173 300 181Z" />
        <path d="M810 201Q884 195 917 198Q961 186 1017 196L1140 202ZM837 173L967 170L1044 174Z" />
      </g>
      <path
        fill="#e2d8b8"
        d={ridge(
          [154, 192, 220, 202, 241, 263, 276, 308, 332, 329, 342, 325, 317, 293, 252, 269, 227, 221, 173, 189, 150],
          3,
        )}
      />
      <path
        fill="#b2c3ac"
        d={ridge(
          [216, 185, 182, 235, 250, 282, 271, 297, 327, 346, 357, 345, 329, 320, 303, 264, 246, 232, 204, 227, 212],
          1,
        )}
      />
      <path
        fill="#87a99a"
        d={ridge(
          [174, 231, 241, 282, 284, 304, 329, 322, 351, 362, 355, 358, 349, 343, 322, 304, 319, 275, 271, 249, 224],
          5,
        )}
      />
      <path fill="url(#rr-haze)" d="M0 140H1200V365H0Z" />
      <path fill="#789d8d" d="M0 237Q161 260 247 314T555 365H0ZM1200 262Q1091 232 999 299T688 367H1200Z" />
      <path fill="url(#rr-lake)" d="M0 362H1200V450H0Z" />
      {[0, 1].map((side) => (
        <g key={side} transform={side ? 'translate(1200 0) scale(-1 1)' : ''}>
          {[0, 1, 2].map((layer) => {
            const n = layer === 0 ? 112 : layer === 1 ? 62 : 26;
            const width = [462, 350, 250][layer] + side * 28;
            const y = (t: number) =>
              [292, 334, 395][layer] + (84 - layer * 9) * Math.pow(t, 0.72) + Math.sin(t * 9 + layer * 2 + side) * 5;
            return (
              <g key={layer} fill={['#557f72', '#315f54', '#143e38'][layer]}>
                <path
                  d={
                    'M0 ' +
                    y(0) +
                    ' ' +
                    Array.from(
                      { length: 40 },
                      (_, i) => 'L' + (((i + 1) * width) / 40).toFixed(1) + ' ' + y((i + 1) / 40).toFixed(1),
                    ).join(' ') +
                    'l26 3L0 ' +
                    (y(1) + layer * 28 + 6) +
                    'Z'
                  }
                />
                {Array.from({ length: n }, (_, i) => {
                  const t = (i + noise(i + side) * 0.8) / n,
                    h = (0.2 + noise(i * 6 + layer * 50 + side) * 0.92) * [0.5, 1.12, 2.45][layer] * (1 - t * 0.87);
                  return (
                    <use
                      key={i}
                      href={'#rr-pine' + ((i % 3) + 1)}
                      transform={
                        'translate(' +
                        (t * width).toFixed(1) +
                        ' ' +
                        (y(t) + 2).toFixed(1) +
                        ') scale(' +
                        h.toFixed(2) +
                        ')'
                      }
                    />
                  );
                })}
              </g>
            );
          })}
          <path fill="#113730" d="M0 392Q124 409 212 429T399 450H0Z" />
          <path fill="#407568" opacity=".49" d="M0 397H369L325 402L344 406L101 422Z" />
        </g>
      ))}
      <g strokeLinecap="round">
        {Array.from({ length: 112 }, (_, i) => {
          const x = 220 + noise(i) * 760,
            y = 364 + noise(i + 5) * 85;
          return (
            <path
              key={i}
              d={'M' + x.toFixed(1) + ' ' + y.toFixed(1) + 'h' + (noise(i + 11) * 82).toFixed(1)}
              stroke={i % 3 ? '#fff6dc' : '#427564'}
              strokeWidth={i % 4 === 1 ? '1.8' : '.9'}
              opacity={i % 3 ? '.57' : '.24'}
            />
          );
        })}
      </g>
      <g transform="translate(748 397)">
        <path fill="#355448" d="M-21 0L22 -1L16 4H-13ZM1 -34H2V1H1Z" />
        <path fill="#fff9e8" d="M0 -33V-3H-17ZM4 -25L17 -4H4Z" />
        <path fill="#a87646" opacity=".42" d="M-13 7H15L2 10L10 14H-9L2 18L-7 19Z" />
      </g>
      <g fill="#405f52">
        {[
          [960, 129, 0.76],
          [989, 114, 1],
          [1033, 137, 0.62],
          [1012, 154, 0.47],
          [266, 106, 0.55],
          [295, 97, 0.34],
        ].map(([x, y, s]) => (
          <use key={x} href="#rr-bird" transform={'translate(' + x + ' ' + y + ') scale(' + s + ')'} />
        ))}
      </g>
      <path d="M0 0H1200V450H0Z" filter="url(#rr-grain)" opacity=".14" style={{ mixBlendMode: 'multiply' }} />
    </svg>
  );
});

export function Cover({ index }: { index: number }) {
  return (
    <span className="rr-cover" aria-hidden="true">
      <svg viewBox="0 0 100 144">
        {index === 0 ? (
          <>
            <path fill="#12344a" d="M0 0H100V144H0Z" />
            {Array.from({ length: 46 }, (_, i) => (
              <circle
                key={i}
                cx={(noise(i) * 100).toFixed(2)}
                cy={(noise(i + 12) * 94).toFixed(2)}
                r={(noise(i) * 0.7 + 0.16).toFixed(2)}
                fill="#fff8c9"
              />
            ))}
            <circle cx="71" cy="41" r="13" fill="#fff2c4" />
            <circle cx="76" cy="37" r="11" fill="#12344a" />
            <path fill="#d7b068" d="M42 65L100 39V64L42 68Z" opacity=".59" />
            <path fill="#f1dcad" d="M34 66H43L47 110H30ZM34 63H43V59H34Z" />
            <path fill="#c66f49" d="M31 60L38 54L46 60ZM33 75H44V83H33ZM32 91H46V99H32Z" />
            <path fill="#43858a" d="M0 116Q40 126 100 101V144H0Z" />
            <path fill="#0c202d" d="M0 91L26 102L48 100L72 122L43 126L67 137L100 133V144H0Z" />
          </>
        ) : index === 1 ? (
          <>
            <path fill="#305c49" d="M0 0H100V144H0Z" />
            <rect x="8" y="7" width="85" height="130" fill="none" stroke="#d3c393" strokeWidth=".7" />
            <circle cx="53" cy="48" r="24" fill="#d5ca95" />
            <g transform="translate(36 133) rotate(12)">
              <path stroke="#ebe1ac" d="M0 0Q-5 -80 12 -113" fill="none" />
              {Array.from({ length: 9 }, (_, i) => (
                <g
                  key={i}
                  transform={
                    'translate(' + (i < 5 ? 0 : i - 4) + ' ' + (-i * 11 - 6) + ') scale(' + (1 - i * 0.07) + ')'
                  }
                >
                  <path fill={i > 4 ? '#326b52' : '#9bb383'} d="M0 0Q-26 1 -32 -23Q-12 -23 0 0" />
                  <path fill={i > 4 ? '#174b3c' : '#e2da95'} d="M-1 -5Q4 -28 31 -32Q19 -7 -1 -5" />
                </g>
              ))}
            </g>
          </>
        ) : (
          <>
            <path fill="#c46039" d="M0 0H100V144H0Z" />
            <circle cx="55" cy="56" r="32" fill="#f6d28f" />
            <path fill="#df8d54" d="M0 64L21 43L69 88L100 49V144H0Z" />
            <path fill="#903e33" d="M0 70L41 88L70 71L100 58V144H0Z" />
            <path
              fill="#402e32"
              d="M0 88H100V144H97V112A10 10 0 0 0 77 112V144H68V112A10 10 0 0 0 48 112V144H39V112A10 10 0 0 0 19 112V144H0ZM0 78H48V85H0ZM50 76H59V80H68V74H71V86H50Z"
            />
            <path d="M70 71Q66 58 46 61T10 45" stroke="#f6d28f" strokeWidth="5" fill="none" />
          </>
        )}
      </svg>
    </span>
  );
}
