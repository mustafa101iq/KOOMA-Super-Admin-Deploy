import type {ReactNode} from 'react';
import {formatCount, formatDate, formatDateTime, formatNumber, formatPercent, moneyParts, FALLBACK} from './format';

const cx = (...parts: (string | false | undefined)[]) => parts.filter(Boolean).join(' ');

/** Grouped number, isolated LTR inside RTL text: 1,250,000 */
export function Num({value, digits = 0, fallback = FALLBACK, className}: {value: unknown; digits?: number; fallback?: string; className?: string}) {
  return <bdi dir="ltr" className={cx('kf-num', className)}>{formatNumber(value, {maxFractionDigits: digits, fallback})}</bdi>;
}

/** Integer count (truncated). */
export function Count({value, fallback = FALLBACK, className}: {value: unknown; fallback?: string; className?: string}) {
  return <bdi dir="ltr" className={cx('kf-num', className)}>{formatCount(value, fallback)}</bdi>;
}

/**
 * IQD amount — always "number then currency" in Arabic reading order
 * (visually: د.ع 350,000 with the number on the right). The wrapper forces
 * dir="rtl" so a parent with dir="ltr" can never flip the order.
 */
export function Money({value, fallback = FALLBACK, className, suffix}: {value: unknown; fallback?: string; className?: string; suffix?: ReactNode}) {
  const parts = moneyParts(value);
  if (!parts) return <span className={cx('kf-money is-empty', className)} dir="rtl">{fallback}</span>;
  return <span className={cx('kf-money', className)} dir="rtl">
    <bdi dir="ltr" className="kf-num">{parts.amount}</bdi>{' '}<span className="kf-cur">{parts.currency}</span>{suffix}
  </span>;
}

/** "used / total" in LTR order. */
export function Ratio({used, total, className}: {used: unknown; total: unknown; className?: string}) {
  return <bdi dir="ltr" className={cx('kf-num kf-ratio', className)}>{formatCount(used)} / {formatCount(total)}</bdi>;
}

export function Percent({value, digits = 0, className}: {value: unknown; digits?: number; className?: string}) {
  return <bdi dir="ltr" className={cx('kf-num', className)}>{formatPercent(value, {digits})}</bdi>;
}

/** Date (or date+time) in LTR isolate: 2026-11-20 */
export function DateText({value, withTime = false, fallback = FALLBACK, className}: {value: unknown; withTime?: boolean; fallback?: string; className?: string}) {
  const text = withTime ? formatDateTime(value, fallback) : formatDate(value, fallback);
  const iso = typeof value === 'string' && text !== fallback ? value : undefined;
  return <time dir="ltr" className={cx('kf-date', className)} dateTime={iso}>{text}</time>;
}

/** Technical text (IDs, slugs, usernames, phones) readable LTR, sitting in RTL flow. */
export function Ltr({children, className, title}: {children: ReactNode; className?: string; title?: string}) {
  return <bdi dir="ltr" className={cx('kf-ltr', className)} title={title}>{children}</bdi>;
}
