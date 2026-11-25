import {useEffect, useLayoutEffect, useRef, useState, type InputHTMLAttributes} from 'react';
import {caretForDigitIndex, digitsBefore, groupPhone, normalizePhone, PHONE_ERROR, PHONE_MAX_DIGITS} from './format';

type NativeProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'defaultValue' | 'onChange' | 'type' | 'maxLength'>;

export interface PhoneInputProps extends NativeProps {
  /** Raw digits kept by the form (local form 07XXXXXXXXX). */
  value: string;
  /** Receives digits only — exactly what the backend expects. */
  onValueChange: (digits: string) => void;
  /** Show the Arabic validation message below the field after the user leaves it. */
  showError?: boolean;
}

/**
 * Iraqi phone input: digits only (Arabic-Indic converted), max 11 digits, paste of
 * +964 / 00964 / 964 converted to 07…, displayed as 0770 123 4567 while typing.
 * Typed LTR but right-aligned in RTL forms (see rtl-format.css).
 */
export function PhoneInput({value, onValueChange, showError = true, onBlur, className, ...rest}: PhoneInputProps) {
  const ref = useRef<HTMLInputElement>(null);
  const [text, setText] = useState(() => groupPhone(normalizePhone(value)));
  const [touched, setTouched] = useState(false);
  const pendingCaret = useRef<number | null>(null);

  // Sync when the form value changes from outside (reset, server data).
  useEffect(() => {
    const digits = normalizePhone(value);
    if (digits !== text.replace(/\D/g, '')) setText(groupPhone(digits));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  useLayoutEffect(() => {
    const el = ref.current;
    if (el && pendingCaret.current !== null && document.activeElement === el) {
      try { el.setSelectionRange(pendingCaret.current, pendingCaret.current); } catch { /* ignore */ }
    }
    pendingCaret.current = null;
  }, [text]);

  function handleChange(raw: string, caret: number) {
    const before = digitsBefore(raw, caret);
    const rawDigits = raw.replace(/[^\d٠-٩۰-۹]/g, '').length;
    const digits = normalizePhone(raw);
    // International prefix converted (964… → 0…): keep the caret at the end of the number.
    const shifted = rawDigits !== digits.length ? digits.length : Math.min(before, digits.length);
    const formatted = groupPhone(digits);
    pendingCaret.current = caretForDigitIndex(formatted, shifted);
    setText(formatted);
    onValueChange(digits);
  }

  const digits = text.replace(/\D/g, '');
  const invalid = touched && showError && digits.length > 0 && !/^07\d{9}$/.test(digits);
  return <>
    <input
      {...rest}
      ref={ref}
      type="tel"
      inputMode="tel"
      autoComplete={rest.autoComplete ?? 'tel'}
      dir="ltr"
      className={['kf-phone-input', className].filter(Boolean).join(' ')}
      value={text}
      placeholder={rest.placeholder ?? '0770 123 4567'}
      // 11 digits + 2 spaces; extra typing is blocked by normalizePhone.
      maxLength={PHONE_MAX_DIGITS + 2 + 6}
      aria-invalid={invalid || rest['aria-invalid'] ? true : undefined}
      onChange={e => handleChange(e.target.value, e.target.selectionStart ?? e.target.value.length)}
      onBlur={e => { setTouched(true); onBlur?.(e); }}
    />
    {invalid && <small className="error" role="alert">{PHONE_ERROR}</small>}
  </>;
}
