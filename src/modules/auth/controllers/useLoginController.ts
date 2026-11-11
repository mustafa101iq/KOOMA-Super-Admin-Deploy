import {useState,type FormEvent} from 'react';
import type {LoginFormData} from '../models/login.form';

/** Presentation-only state. Authentication itself remains in the API service. */
export function useLoginController(onLogin:(identifier:string,password:string)=>Promise<void>) {
  const [identifier,setIdentifier]=useState<LoginFormData['identifier']>('');
  const [password,setPassword]=useState<LoginFormData['password']>('');
  const [showPassword,setShowPassword]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');

  async function handleLogin(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if(busy)return;
    if(identifier.trim().length<3||password.length<8){setError('اسم الدخول 3 أحرف على الأقل وكلمة المرور 8 أحرف على الأقل.');return;}
    setBusy(true);setError('');
    try{await onLogin(identifier.trim(),password);}
    catch(cause){setError(cause instanceof Error?cause.message:'تعذر تسجيل الدخول.');}
    finally{setBusy(false);setPassword('');}
  }
  return {identifier,setIdentifier,password,setPassword,showPassword,setShowPassword,busy,error,handleLogin};
}
