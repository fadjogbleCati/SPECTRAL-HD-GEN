"use client";
import { useId, type ReactNode } from "react";

export interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  /** Display transform, e.g. v => v * 100 for a percentage. */
  format?: (v: number) => string;
  onChange: (v: number) => void;
  hint?: string;
  testId?: string;
}

export function Slider({ label, value, min, max, step = 1, unit = "", format, onChange, hint, testId }: SliderProps) {
  const id = useId();
  const shown = format ? format(value) : String(+value.toFixed(3));
  return (
    <div className="iorl-control">
      <div className="iorl-control-head">
        <label htmlFor={id}>{label}</label>
        <output htmlFor={id} className="iorl-value">
          {shown}
          {unit}
        </output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        data-testid={testId}
        onChange={(e) => onChange(Number(e.currentTarget.value))}
      />
      {hint ? <p className="iorl-hint">{hint}</p> : null}
    </div>
  );
}

export interface SegmentedProps<T extends string> {
  label: string;
  value: T;
  options: readonly { value: T; label: string; title?: string }[];
  onChange: (v: T) => void;
  testId?: string;
}

export function Segmented<T extends string>({ label, value, options, onChange, testId }: SegmentedProps<T>) {
  return (
    <div className="iorl-control" role="group" aria-label={label} data-testid={testId}>
      <div className="iorl-control-head">
        <span>{label}</span>
      </div>
      <div className="iorl-segmented">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            title={o.title}
            aria-pressed={o.value === value}
            className={o.value === value ? "is-active" : undefined}
            onClick={() => onChange(o.value)}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export interface ToggleProps {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}

export function Toggle({ label, checked, onChange }: ToggleProps) {
  return (
    <label className="iorl-toggle">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.currentTarget.checked)} />
      <span>{label}</span>
    </label>
  );
}

export interface PresetsProps {
  label: string;
  presets: readonly { id: string; label: string; title?: string; onSelect: () => void; active?: boolean }[];
}

export function Presets({ label, presets }: PresetsProps) {
  return (
    <div className="iorl-control" role="group" aria-label={label}>
      <div className="iorl-control-head">
        <span>{label}</span>
      </div>
      <div className="iorl-presets">
        {presets.map((p) => (
          <button key={p.id} type="button" title={p.title} className={p.active ? "is-active" : undefined} onClick={p.onSelect}>
            {p.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function ControlGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="iorl-group">
      <legend>{title}</legend>
      {children}
    </fieldset>
  );
}
