export function usagePercent(used:number,limit:number):number {return Number.isFinite(used)&&Number.isFinite(limit)&&limit>0?Math.max(0,Math.min(100,Math.round(used/limit*100))):0;}
export function displayDate(value:string):string {if(!value)return 'غير متوفر';const date=new Date(value);return Number.isNaN(date.getTime())?'تاريخ غير صالح':date.toLocaleDateString('ar-IQ');}
