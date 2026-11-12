import {useEffect,useState,type FormEvent} from 'react';

import type {PlatformPlan} from '../../../core/api/api.types';


import type {PlanDraft} from '../models/plan.form';
export type {PlanDraft} from '../models/plan.form';
type Props = {
  initial?: PlatformPlan;
  existingIds: string[];
  onSave: (plan: PlanDraft) => void | Promise<void>;
  onCancel: () => void;
  isLive?: boolean;
  saving?: boolean;
  serverError?: string;
  fieldErrors?:Record<string,string[]>;
  onChange?: () => void;
};
const newDraft = (nextOrder: number): PlanDraft => ({
  id: '', name: '', monthly_price: 0, subscriber_limit: 0, tower_limit: 0,
  description: '', active: true, sort_order: nextOrder,
});

export function usePlanEditorController({initial,existingIds,onSave,saving,onChange}:Props){
  const [draft, setDraft] = useState<PlanDraft>(() => initial ? {
    id: initial.id, name: initial.name, description: initial.description,
    monthly_price: initial.monthly_price, subscriber_limit: initial.subscriber_limit,
    tower_limit: initial.tower_limit, active: initial.active, sort_order: initial.sort_order,
  } : newDraft(existingIds.length + 1));
  const [error, setError] = useState('');
  const [showTips, setShowTips] = useState(true);
  const isEdit = Boolean(initial);
  const update = <K extends keyof PlanDraft>(name: K, value: PlanDraft[K]) => {
    setDraft(prev => ({ ...prev, [name]: value }));
    setError('');
    onChange?.();
  };
  useEffect(() => { window.scrollTo({top: 0, behavior: 'smooth'}); }, []);

  function handleSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (saving) return;
    const id = draft.id.trim().toLowerCase();
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) || id.length > 20) {
      setError('معرّف الباقة يجب أن يكون إنكليزي صغيراً، بلا مسافات، وبحد أقصى 20 حرفاً.');return;
    }
    if (!draft.name.trim() || draft.name.trim().length > 80) {
      setError('أدخلي اسماً واضحاً للباقة (حتى 80 حرفاً).');return;
    }
    if (!isEdit && existingIds.includes(id)) {
      setError('معرّف الباقة مستخدم بالفعل. اختاري معرّفاً مختلفاً.');return;
    }
    const numeric = [draft.monthly_price, draft.subscriber_limit, draft.tower_limit];
    if (numeric.some(x => !Number.isSafeInteger(x) || x <= 0 || x > 2147483647)) {
      setError('السعر وحدود المشتركين والأبراج يجب أن تكون أعداداً صحيحة موجبة.');return;
    }
    if (!Number.isSafeInteger(draft.sort_order) || draft.sort_order < 0) {
      setError('ترتيب الظهور يجب أن يكون عدداً صحيحاً غير سالب.');return;
    }
    onSave({ ...draft, id, name: draft.name.trim(), description: draft.description?.trim() || null });
  }


 return {draft,error,showTips,setShowTips,isEdit,update,handleSave};
}
