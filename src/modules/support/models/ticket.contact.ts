import {isObj, pick, text, toObject} from '../../../shared/api/normalize';

/**
 * Company contact details shown in a support ticket — only what the backend really returns.
 * GET /tenants/{id}: name, phone, owner {name, username, phone}. There is no email or
 * WhatsApp field on the server (see docs/BACKEND-GAPS.md); WhatsApp is a wa.me link
 * derived from the phone number.
 */
export interface TicketContact {
  tenantId: string;
  companyName: string;
  companyPhone: string;
  ownerName: string;
  ownerUsername: string;
  ownerPhone: string;
}

export function normalizeTicketContact(raw: unknown, tenantId = ''): TicketContact | null {
  const x = toObject(raw, 'tenant');
  if (!x) return null;
  const ownerRaw = pick(x, 'owner');
  const owner = isObj(ownerRaw) ? ownerRaw : undefined;
  return {
    tenantId: text(pick(x, 'id')) || tenantId,
    companyName: text(pick(x, 'name')),
    companyPhone: text(pick(x, 'phone')),
    ownerName: text(pick(owner, 'name')) || text(pick(x, 'owner_name', 'ownerName')),
    ownerUsername: text(pick(owner, 'username')) || text(pick(x, 'owner_username', 'ownerUsername')),
    ownerPhone: text(pick(owner, 'phone')) || text(pick(x, 'owner_phone', 'ownerPhone')),
  };
}
