import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, isDemo } from '../lib/api';
import { useAuth } from '../App';

export default function Login() {
  const [contact, setContact] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<1 | 2>(1);
  const [devCode, setDevCode] = useState('');
  const [err, setErr] = useState('');
  const { setUser } = useAuth();
  const navigate = useNavigate();

  const requestCode = async () => {
    setErr('');
    if (!contact.trim()) return setErr('Укажите телефон или email');
    if (!password.trim()) return setErr('Укажите пароль доступа');
    try {
      const r = await api.requestCode(contact.trim(), password.trim());
      setDevCode(r.devCode || '');
      setStep(2);
    } catch (e: any) { setErr(e.message); }
  };

  const verify = async () => {
    setErr('');
    try {
      const r = await api.verify(contact.trim(), code.trim(), password.trim());
      setUser(r.user);
      navigate('/');
    } catch (e: any) { setErr(e.message); }
  };

  return (
    <div className="py-10 max-w-sm mx-auto">
      <div className="text-center mb-8">
        <div className="text-6xl mb-3">🏎</div>
        <h1 className="text-2xl font-bold">Ипподром</h1>
        <p className="text-slate-400 text-sm mt-1">Конюшня, бортжурнал и сервисная история от вашего дилера</p>
      </div>

      <div className="card p-4 space-y-3">
        <div>
          <label className="label">Телефон или email</label>
          <input className="input" placeholder="+7 900 000-00-00" value={contact} disabled={step === 2} onChange={(e) => setContact(e.target.value)} />
        </div>

        <div>
          <label className="label">Пароль доступа</label>
          <input className="input" type="password" placeholder="••••••" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>

        {step === 2 && (
          <div>
            <label className="label">Код из SMS</label>
            <input className="input text-center text-xl tracking-widest" inputMode="numeric" maxLength={4} value={code} onChange={(e) => setCode(e.target.value)} />
            {devCode && <div className="text-xs text-orange-300 mt-2">Демо-режим: код <b>{devCode}</b></div>}
            {!devCode && <div className="text-xs text-slate-500 mt-2">Введите код из SMS/email</div>}
          </div>
        )}

        {isDemo() && <div className="text-xs text-orange-300">Автономный демо-режим: пароль <b>Ravage</b>, код <b>1234</b>, вход как админ.</div>}

        {err && <div className="text-sm text-red-400">{err}</div>}

        {step === 1
          ? <button onClick={requestCode} className="btn-primary w-full">Получить код</button>
          : <button onClick={verify} className="btn-primary w-full">Войти</button>}
      </div>
    </div>
  );
}
