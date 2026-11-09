import {useEffect} from 'react';
export function useDialogAccessibility(){useEffect(()=>{
 let active:HTMLElement|null=null,previous:HTMLElement|null=null;const overflow=document.body.style.overflow;
 const dialog=()=>Array.from(document.querySelectorAll<HTMLElement>('[role="dialog"][aria-modal="true"],[role="alertdialog"][aria-modal="true"]')).filter(x=>x.getClientRects().length).at(-1)??null;
 const targets=(el:HTMLElement)=>Array.from(el.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),textarea:not(:disabled),select:not(:disabled),a[href],[tabindex="0"]')).filter(x=>x.getClientRects().length);
 const sync=()=>{const next=dialog();if(next===active)return;if(next){previous=document.activeElement instanceof HTMLElement?document.activeElement:null;active=next;document.body.style.overflow='hidden';targets(next)[0]?.focus();}else{active=null;document.body.style.overflow=overflow;previous?.isConnected&&previous.focus();}};
 const observer=new MutationObserver(sync);observer.observe(document.body,{childList:true,subtree:true});
 const key=(e:KeyboardEvent)=>{const el=dialog();if(!el)return;const list=targets(el);if(e.key==='Tab'&&list.length){const first=list[0],last=list[list.length-1];if(e.shiftKey&&(document.activeElement===first||!el.contains(document.activeElement))){e.preventDefault();last.focus();}else if(!e.shiftKey&&(document.activeElement===last||!el.contains(document.activeElement))){e.preventDefault();first.focus();}}if(e.key==='Escape'){const close=list.find(x=>x instanceof HTMLButtonElement&&(/^(إغلاق|إلغاء)$/.test(x.textContent?.trim()??'')||x.getAttribute('aria-label')==='إغلاق'));if(close){e.preventDefault();close.click();}}};
 document.addEventListener('keydown',key,true);sync();return()=>{observer.disconnect();document.removeEventListener('keydown',key,true);document.body.style.overflow=overflow;};
 },[]);}
