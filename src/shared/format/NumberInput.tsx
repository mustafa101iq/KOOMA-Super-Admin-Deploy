import {useEffect, useLayoutEffect, useRef, useState, type InputHTMLAttributes, type KeyboardEvent, type ReactNode} from 'react';
import {caretForDigitIndex, digitsBefore, formatInputValue, groupDigits, sanitizeDigits} from './format';

type NativeProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'defaultValue' | 'onChange' | 'type' | 'min' | 'max' | 'maxLength'>;

export interface NumberInputProps extends NativeProps {
  /** Raw numeric value kept by the form (null = empty). */
  value: number | null | undefined;
  /** Receives the plain number (no separators) or null when cleared. */
  onValueChange: (value: number | null) => void;
  /** Max number of digits that can be typed (default 12). */
  maxDigits?: number;
  /** Values above max are clamped while typing. min is left to form validation. */
  max?: number;
  min?: number;
  /** Show an empty field instead of "0". */
  zeroAsEmpty?: boolean;
  /** Optional unit shown inside the field (e.g. د.ع). */
  suffix?: ReactNode;
  wrapperClassName?: string;
}

/**
 * Integer input that shows thousands separators while typing (1,000,000),
 * keeps the caret in place, accepts paste and Arabic-Indic digits, and emits
 * a plain number for the API. Right-aligned in RTL; digits typed LTR.
 */
export function NumberInput({value, onValueChange, maxDigits = 12, max, min, zeroAsEmpty = false, suffix, wrapperClassName, className, onKeyDown, onBlur, ...rest}: NumberInputProps) {
  const ref = useRef<HTMLInputElement>(null);
  const [text, setText] = useState(() => formatInputValue(value, zeroAsEmpty));
  const pendingCaret = useRef<number | null>(null);

  // Sync when the value changes from outside (reset, preset buttons, server data).
  useEffect(() => {
    const current = text.replace(/\D/g, '');
    const external = formatInputValue(value, zeroAsEmpty).replace(/\D/g, '');
    if (current !== external) setText(formatInputValue(value, zeroAsEmpty));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, zeroAsEmpty]);

  useLayoutEffect(() => {
    const el = ref.current;
    if (el && pendingCaret.current !== null && document.activeElement === el) {
      const pos = pendingCaret.current;
      try { el.setSelectionRange(pos, pos); } catch { /* some input modes disallow selection */ }
    }
    pendingCaret.current = null;
  }, [text]);

  function commit(digits: string, digitIndex: number) {
    let next = digits;
    if (max !== undefined && next && Number(next) > max) { next = String(Math.trunc(max)); digitIndex = next.length; }
    const formatted = groupDigits(next);
    pendingCaret.current = caretForDigitIndex(formatted, Math.min(digitIndex, next.length));
    setText(formatted);
    onValueChange(next === '' ? null : Number(next));
  }

  function handleChange(raw: string, caret: number) {
    const before = digitsBefore(raw, caret);
    const all = sanitizeDigits(raw, maxDigits);
    // Leading zeros removed by sanitize shift the caret left.
    const rawDigits = raw.replace(/[^\d٠-٩۰-۹]/g, '');
    const dropped = Math.max(0, Math.min(rawDigits.length, maxDigits) - all.length);
    commit(raw.trim() === '' ? '' : all, Math.max(0, before - dropped));
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    onKeyDown?.(e);
    if (e.defaultPrevented) return;
    const el = e.currentTarget;
    const start = el.selectionStart ?? 0, end = el.selectionEnd ?? 0;
    if (start !== end) return;
    // Deleting across a separator removes the neighbouring digit instead of doing nothing.
    if (e.key === 'Backspace' && start > 0 && text[start - 1] === ',') {
      e.preventDefault();
      const idx = digitsBefore(text, start - 1);
      const digits = text.replace(/\D/g, '');
      commit(sanitizeDigits(digits.slice(0, idx - 1) + digits.slice(idx), maxDigits), idx - 1);
    } else if (e.key === 'Delete' && text[start] === ',') {
      e.preventDefault();
      const idx = digitsBefore(text, start);
      const digits = text.replace(/\D/g, '');
      commit(sanitizeDigits(digits.slice(0, idx) + digits.slice(idx + 1), maxDigits), idx);
    }
  }

  const input = <input
    {...rest}
    ref={ref}
    type="text"
    inputMode="numeric"
    autoComplete={rest.autoComplete ?? 'off'}
    dir="ltr"
    className={['kf-number-input', className].filter(Boolean).join(' ')}
    value={text}
    aria-valuemin={min}
    aria-valuemax={max}
    onKeyDown={handleKeyDown}
    onChange={e => handleChange(e.target.value, e.target.selectionStart ?? e.target.value.length)}
    onBlur={e => { if (zeroAsEmpty === false && text === '' && value === 0) setText('0'); onBlur?.(e); }}
  />;
  if (!suffix) return input;
  return <span className={['kf-number-field', wrapperClassName].filter(Boolean).join(' ')}>{input}<span className="kf-number-suffix" aria-hidden="true">{suffix}</span></span>;
}
