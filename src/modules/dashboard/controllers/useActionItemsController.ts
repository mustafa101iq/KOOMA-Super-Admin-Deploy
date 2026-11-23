import {useEffect, useMemo, useState} from 'react';
import {useFeatureService} from '../../../shared/hooks/useFeatureService';
import {actionItemsService} from '../services/actionItems.service';
import {buildActionItems, pendingOnly, type ActionInputs} from '../models/actionItems';
import {normalizeInvoices} from '../../payments/models/invoice.normalize';
import {normalizeTicketSummary} from '../../support/models/ticket.normalize';
import {collectPages} from '../../../shared/api/collectPages';

/** Reads only: invoices + ticket summary; companies and pending upgrades come from the page. */
export function useActionItemsController({token, companies, pendingUpgrades}: {token: string; companies: ActionInputs['companies']; pendingUpgrades: number | null}) {
  const api = useFeatureService(actionItemsService, 'action-items', ['invoices', 'ticketSummary']);
  const [invoices, setInvoices] = useState<ActionInputs['invoices']>(null);
  const [tickets, setTickets] = useState<ActionInputs['tickets']>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let alive = true;
    setLoading(true);
    Promise.allSettled([
      collectPages((p, n) => api.invoices(token, p, n), raw => normalizeInvoices(raw)),
      api.ticketSummary(token).then(normalizeTicketSummary),
    ]).then(([inv, sum]) => {
      if (!alive) return;
      setInvoices(inv.status === 'fulfilled' ? inv.value.items : null);
      setTickets(sum.status === 'fulfilled' ? (sum.value.byState ?? null) : null);
      setLoading(false);
    });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);
  const items = useMemo(() => buildActionItems({now: new Date(), invoices, companies, pendingUpgrades, tickets}), [invoices, companies, pendingUpgrades, tickets]);
  return {loading, items: pendingOnly(items), allClear: !loading && pendingOnly(items).length === 0};
}
