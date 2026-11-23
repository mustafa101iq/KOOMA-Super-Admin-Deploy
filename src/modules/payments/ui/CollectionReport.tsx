import {ArrowDownToLine, PieChart} from 'lucide-react';
import {agingCsvRows, agingLabel, buildCollectionReport, type ReportInvoice} from '../models/invoiceReport';
import {downloadCsv} from '../../../shared/ui/platformSections';
import {Count, Money, Percent, formatDate} from '../../../shared/format/index';

/** "تقرير التحصيل": collected vs billed, collection rate and aging of unpaid invoices. */
export function CollectionReport({invoices}: {invoices: ReportInvoice[]}) {
  const r = buildCollectionReport(invoices);
  const max = Math.max(1, ...r.buckets.map(b => b.amount));
  const exportCsv = () => downloadCsv('kooma-collection-aging.csv',
    ['Invoice', 'Company', 'Amount IQD', 'Paid IQD', 'Balance IQD', 'Due', 'Days overdue', 'Aging'], agingCsvRows(r, v => formatDate(v, '')));
  return <section className="panel admin-section-panel kooma-collection-report" aria-labelledby="collection-title">
    <div className="admin-panel-bar">
      <div><h2 id="collection-title"><PieChart size={19} aria-hidden="true"/> تقرير التحصيل</h2><p>محسوب من الفواتير المحمّلة؛ المسودات والفواتير الملغاة غير محسوبة.</p></div>
      <button type="button" className="btn light small" disabled={!r.open.length} onClick={exportCsv}><ArrowDownToLine size={15} aria-hidden="true"/> أعمار الديون CSV</button>
    </div>
    <div className="admin-fact-grid">
      <div><span>إجمالي المفوتر</span><strong><Money value={r.billed}/></strong></div>
      <div><span>المحصّل</span><strong><Money value={r.collected}/></strong></div>
      <div><span>المتبقي</span><strong><Money value={r.outstanding}/></strong></div>
      <div><span>نسبة التحصيل</span><strong>{r.rate === null ? '—' : <Percent value={r.rate} digits={1}/>}</strong></div>
    </div>
    {r.outstanding > 0 ? <ul className="kooma-aging-list">{r.buckets.filter(b => b.count > 0).map(b => <li key={b.key} className={`aging-${b.key}`}>
      <div className="kooma-aging-top"><span>{agingLabel[b.key]}</span><strong><Money value={b.amount}/> <em>· <Count value={b.count}/> فاتورة</em></strong></div>
      <div className="kooma-aging-track" aria-hidden="true"><span style={{width: `${Math.max(4, Math.round(b.amount / max * 100))}%`}}/></div>
    </li>)}</ul> : <p className="kooma-live-muted">لا توجد مبالغ مستحقة.</p>}
  </section>;
}
