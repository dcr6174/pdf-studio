import { X, RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { defaults, fonts, themes, type Settings, type SettingChange, type Theme } from '@/lib/reading/model';

export function Icon({
  label,
  action,
  children,
  on,
  disabled,
  className = '',
}: {
  label: string;
  action: () => void;
  children: ReactNode;
  on?: boolean;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      className={'rr-icon ' + className}
      title={label}
      aria-label={label}
      data-label={label}
      aria-pressed={on}
      onClick={action}
      disabled={disabled}
    >
      {children}
    </button>
  );
}
export function Panel({
  title,
  close,
  children,
  left = false,
  modal = false,
  active = true,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
  left?: boolean;
  modal?: boolean;
  active?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!active) return;
    const el = dialog.current!;
    const prior = document.activeElement;
    if (modal) el.showModal();
    else el.show();
    (el.querySelector<HTMLElement>('[data-first]') ?? el.querySelector('button'))?.focus({
      preventScroll: true,
    });
    return () => {
      el.close();
      if (prior instanceof HTMLElement) prior.focus({ preventScroll: true });
    };
  }, [title, modal, active]);
  return (
    <dialog
      ref={dialog}
      aria-label={title}
      className={'rr-panel ' + (left ? 'rr-left ' : '') + (modal ? 'rr-modal' : '')}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <div className="rr-panel-top">
        <h2>{title}</h2>
        <Icon label="Close panel" action={close}>
          <X />
        </Icon>
      </div>
      <div className="rr-stack">{children}</div>
    </dialog>
  );
}
export function Range({
  label,
  value,
  set,
  min,
  max,
  step = 1,
  unit = '',
}: {
  label: string;
  value: number;
  set: (v: number) => void;
  min: number;
  max: number;
  step?: number;
  unit?: string;
}) {
  return (
    <label className="rr-range">
      <span>
        {label}
        <output>
          {value}
          {unit}
        </output>
      </span>
      <input
        aria-label={label}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => set(+e.target.value)}
      />
    </label>
  );
}
export function Toggle({ label, value, set }: { label: string; value: boolean; set: (v: boolean) => void }) {
  return (
    <label className="rr-toggle">
      {label}
      <input type="checkbox" checked={value} onChange={(e) => set(e.target.checked)} />
    </label>
  );
}
export function Options({
  label,
  choices,
  value,
  set,
}: {
  label: string;
  choices: readonly string[];
  value: string;
  set: (v: string) => void;
}) {
  return (
    <div className="rr-segment" role="group" aria-label={label}>
      {choices.map((v) => (
        <button type="button" key={v} aria-pressed={v === value} onClick={() => set(v)}>
          {v}
        </button>
      ))}
    </div>
  );
}
// Custom font bytes are held only in the document's FontFaceSet.
let localFace: FontFace | undefined;
function PersonalFont({ change }: Pick<StyleProps, 'change'>) {
  const file = useRef<HTMLInputElement>(null);
  const [message, status] = useState('');
  async function load(font: File) {
    if (font.size > 12 * 1024 * 1024) {
      status('Choose a font under 12 MB.');
      return;
    }
    try {
      const face = await new FontFace('Reader Local', await font.arrayBuffer()).load();
      if (!file.current) return;
      if (localFace) document.fonts.delete(localFace);
      localFace = face;
      document.fonts.add(face);
      change({ font: 'Custom' });
      status('Font loaded for this session.');
    } catch {
      status('Choose a valid TTF, OTF, WOFF or WOFF2 file.');
    }
  }
  return (
    <>
      <input
        type="file"
        hidden
        aria-label="Choose local font"
        accept=".ttf,.otf,.woff,.woff2"
        ref={file}
        onChange={(e) => {
          const chosen = e.target.files?.[0];
          if (chosen) void load(chosen);
          e.target.value = '';
        }}
      />
      <button className="rr-soft" onClick={() => file.current?.click()}>
        Use a font from this device
      </button>
      {message && (
        <span role="status" className="rr-hint">
          {message}
        </span>
      )}
    </>
  );
}

type StyleProps = { s: Settings; change: SettingChange };
function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const n = parseInt(hex.slice(i, i + 2), 16) / 255;
    return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrastRatio(a: string, b: string) {
  const x = luminance(a),
    y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
export function Appearance({
  s,
  change,
  flow = true,
  fixed = false,
  resetView,
}: { flow?: boolean; fixed?: boolean; resetView?: () => void } & StyleProps) {
  return (
    <>
      <div className="rr-swatches">
        {Object.entries(themes).map(([name, [bg, ink]]) => (
          <button key={name} aria-pressed={s.theme === name} onClick={() => change({ theme: name as Theme })}>
            <span aria-hidden="true" style={{ background: bg, color: ink }}>
              Aa
            </span>
            {name}
          </button>
        ))}
      </div>
      <Options
        label="Other themes"
        choices={['System', 'Scheduled', 'Custom']}
        value={s.theme}
        set={(theme) => change({ theme: theme as Theme })}
      />
      {s.theme === 'Scheduled' && (
        <p className="rr-hint">Paper from 7 am to 7 pm, Dark overnight. Uses your device clock.</p>
      )}
      {s.theme === 'Custom' && (
        <div className="rr-row">
          <label>
            Paper <input type="color" value={s.paper} onChange={(e) => change({ paper: e.target.value })} />
          </label>
          <label>
            Text <input type="color" value={s.ink} onChange={(e) => change({ ink: e.target.value })} />
          </label>
        </div>
      )}
      {s.theme === 'Custom' && contrastRatio(s.paper, s.ink) < 4.5 && (
        <button className="rr-soft rr-warning" onClick={() => change({ paper: '#ffffff', ink: '#182f29' })}>
          Low contrast ({contrastRatio(s.paper, s.ink).toFixed(2)} to 1). Restore readable colors
        </button>
      )}
      {fixed && (
        <>
          <h3>Page colors</h3>
          <Options
            label="Page colors"
            choices={['Original', 'Gray', 'Sepia', 'Night']}
            value={s.pdfColors}
            set={(pdfColors) => change({ pdfColors })}
          />
        </>
      )}
      {flow && (
        <>
          <h3>Typography</h3>
          <label>
            Font
            <select value={s.font} onChange={(e) => change({ font: e.target.value as Settings['font'] })}>
              {Object.entries(fonts)
                .filter(([key]) => key !== 'Custom' || s.font === 'Custom')
                .map(([key, fontFamily]) => (
                  <option key={key} style={{ fontFamily }}>
                    {key}
                  </option>
                ))}
            </select>
          </label>
          <PersonalFont change={change} />
          <Range
            label="Font size"
            min={12}
            max={36}
            unit=" px"
            value={s.size}
            set={(size) => change({ size })}
          />
          <Range
            label="Line height"
            min={1.2}
            max={2.6}
            step={0.02}
            value={s.line}
            set={(line) => change({ line })}
          />
          <Range
            label="Letter spacing"
            min={0}
            max={4}
            step={0.1}
            unit=" px"
            value={s.spacing}
            set={(spacing) => change({ spacing })}
          />
          <Range
            label="Margins"
            min={0}
            max={22}
            unit="%"
            value={s.margin}
            set={(margin) => change({ margin })}
          />
          <Options
            label="Alignment"
            choices={['Start', 'Justify', 'Center']}
            value={s.align}
            set={(align) => change({ align })}
          />
        </>
      )}
      <Range
        label="Reading width"
        min={480}
        max={1480}
        unit=" px"
        step={20}
        value={s.width}
        set={(width) => change({ width })}
      />
      <button
        className="rr-soft"
        onClick={() => {
          resetView?.();
          change({
            theme: defaults.theme,
            paper: defaults.paper,
            ink: defaults.ink,
            font: defaults.font,
            size: 20,
            line: defaults.line,
            spacing: 0,
            margin: 9,
            align: 'Start',
            width: 820,
            pdfColors: 'Original',
          });
        }}
      >
        <RotateCcw />
        Reset appearance
      </button>
    </>
  );
}
export function Comfort({ s, change }: StyleProps) {
  return (
    <>
      <Options
        label="Comfort presets"
        choices={['Daylight', 'Evening', 'Bedtime']}
        value=""
        set={(name) =>
          change(
            name === 'Daylight'
              ? { theme: 'Light', brightness: 100, warmth: 0, contrast: 100 }
              : name === 'Evening'
                ? { theme: 'Sepia', brightness: 88, warmth: 16, contrast: 100 }
                : { theme: 'Dark', brightness: 66, warmth: 28, contrast: 94 },
          )
        }
      />
      <Range
        label="Brightness"
        min={25}
        max={100}
        value={s.brightness}
        set={(brightness) => change({ brightness })}
        unit="%"
      />
      <Range label="Warmth" min={0} max={75} value={s.warmth} set={(warmth) => change({ warmth })} unit="%" />
      <Range
        label="Contrast"
        min={70}
        max={150}
        value={s.contrast}
        set={(contrast) => change({ contrast })}
        unit="%"
      />
      <p className="rr-hint">
        These controls change the reading surface. Your screen settings stay the same.
      </p>
      <h3>Reading guide</h3>
      <Options
        label="Reading guide"
        choices={['Off', 'Ruler', 'Spotlight']}
        value={s.ruler}
        set={(ruler) => change({ ruler })}
      />
      {s.ruler !== 'Off' && (
        <>
          <Range
            label="Guide position"
            min={6}
            max={94}
            value={s.rulerY}
            set={(rulerY) => change({ rulerY })}
            unit="%"
          />
          <Range
            label="Guide height"
            min={24}
            max={180}
            value={s.rulerHeight}
            set={(rulerHeight) => change({ rulerHeight })}
            unit=" px"
          />
        </>
      )}
      <Toggle label="Keep screen awake if supported" value={s.wake} set={(wake) => change({ wake })} />
      <button
        className="rr-soft"
        onClick={() => change({ brightness: 100, warmth: 0, contrast: 100, ruler: 'Off' })}
      >
        <RotateCcw />
        Reset comfort
      </button>
    </>
  );
}
