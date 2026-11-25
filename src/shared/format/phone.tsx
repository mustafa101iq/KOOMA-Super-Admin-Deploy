import {MessageCircle, Phone as PhoneIcon} from 'lucide-react';
import {FALLBACK, formatPhone, telHref, whatsappHref} from './format';

/** Phone shown as 0770 123 4567, always LTR inside RTL text. `link` makes it a tel: link. */
export function Phone({value, link = false, fallback = FALLBACK, className}: {value: unknown; link?: boolean; fallback?: string; className?: string}) {
  const text = formatPhone(value, fallback);
  const href = link ? telHref(value) : null;
  const cls = ['kf-ltr', 'kf-phone', className].filter(Boolean).join(' ');
  return href
    ? <a dir="ltr" className={cls} href={href}>{text}</a>
    : <bdi dir="ltr" className={cls}>{text}</bdi>;
}

/** Call + WhatsApp buttons for a phone (nothing rendered when the number is not usable). */
export function PhoneLinks({value, label}: {value: unknown; /** Who the number belongs to, for screen readers. */ label?: string}) {
  const tel = telHref(value), wa = whatsappHref(value);
  if (!tel && !wa) return null;
  const who = label ? ` ${label}` : '';
  return <span className="kf-phone-links">
    {tel && <a className="kf-phone-link" href={tel} aria-label={`اتصال${who}`} title="اتصال"><PhoneIcon size={14}/></a>}
    {wa && <a className="kf-phone-link is-wa" href={wa} target="_blank" rel="noopener noreferrer" aria-label={`واتساب${who}`} title="واتساب"><MessageCircle size={14}/></a>}
  </span>;
}
