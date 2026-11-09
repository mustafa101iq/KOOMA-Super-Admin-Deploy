import {useEffect} from 'react';
export const navigationEvent='kooma-before-navigation';
export function allowNavigation():boolean{return window.dispatchEvent(new Event(navigationEvent,{cancelable:true}));}
export function useUnsavedChanges(dirty:boolean,busy=false){useEffect(()=>{
 const before=(event:BeforeUnloadEvent)=>{if(!dirty&&!busy)return;event.preventDefault();event.returnValue='';};
 const navigate=(event:Event)=>{if(event.defaultPrevented)return;if(busy){event.preventDefault();return;}if(dirty&&!window.confirm('توجد تغييرات غير محفوظة. هل تريدين مغادرة الصفحة وفقدانها؟'))event.preventDefault();};
 window.addEventListener('beforeunload',before);window.addEventListener(navigationEvent,navigate);
 return()=>{window.removeEventListener('beforeunload',before);window.removeEventListener(navigationEvent,navigate);};
 },[dirty,busy]);}
