import {ChevronLeft} from 'lucide-react';
import {useActionItemsController} from '../controllers/useActionItemsController';
import type {ActionInputs, ActionPage} from '../models/actionItems';
import {Money, formatCount} from '../../../shared/format/index';

/** Home card "يحتاج إجراء" — reuses the home panel styles; every row opens the related page. */
export function ActionItemsPanel({token, companies, pendingUpgrades, onNavigate}: {token: string; companies: ActionInputs['companies']; pendingUpgrades: number | null; onNavigate?: (page: ActionPage) => void}) {
  const c = useActionItemsController({token, companies, pendingUpgrades});
  return <article className="home-panel kooma-todo-panel" aria-labelledby="action-items-title">
    <div className="home-panel-head"><div><h2 id="action-items-title">يحتاج إجراء</h2><p>{c.loading ? 'جارٍ الفحص...' : c.allClear ? 'لا شيء ينتظرك الآن.' : 'اضغط على أي بند لفتح صفحته.'}</p></div></div>
    {!c.loading && !c.allClear && <ul className="kooma-todo-list">{c.items.map(i => <li key={i.key}>
      <button type="button" className={`kooma-todo-row tone-${i.tone}`} disabled={!onNavigate} onClick={() => onNavigate?.(i.page)}>
        <span className="kooma-todo-count">{i.count === null ? '—' : formatCount(i.count)}</span>
        <span className="kooma-todo-copy"><strong>{i.label}</strong><small>{i.count === null ? 'تعذرت القراءة من الخادم' : i.amount ? <>بقيمة <Money value={i.amount}/></> : i.hint}</small></span>
        <ChevronLeft size={16} aria-hidden="true"/>
      </button>
    </li>)}</ul>}
  </article>;
}
