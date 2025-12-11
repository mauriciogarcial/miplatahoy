import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Button } from '../shared/Button';

export const RegisterView: React.FC = () => {
  const { setView, register } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [pwdStrength, setPwdStrength] = useState(0);

  const handlePwdChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setPassword(val);
    let s = 0;
    if (val.length > 5) s++;
    if (val.length > 8) s++;
    if (/[A-Z]/.test(val)) s++;
    if (/[0-9]/.test(val)) s++;
    setPwdStrength(s);
  };

  return (
    <div className="h-screen bg-white p-6 flex flex-col">
      <div className="flex items-center mb-8">
        <button onClick={() => setView('SPLASH')} className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center text-slate-600 hover:bg-slate-100 transition-colors">
          <i className="fa-solid fa-arrow-left"></i>
        </button>
      </div>

      <div className="flex-1 max-w-sm mx-auto w-full">
        <h2 className="text-3xl font-bold text-slate-800 mb-2">Crear Cuenta</h2>
        <p className="text-slate-500 mb-8">Empieza a controlar tu dinero hoy</p>

        <div className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Nombre Completo</label>
            <input type="text" value={name} onChange={e => setName(e.target.value)} className="w-full p-4 bg-slate-50 rounded-xl border border-slate-200 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 transition-all font-medium text-slate-700" placeholder="Juan Pérez" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Correo Electrónico</label>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} className="w-full p-4 bg-slate-50 rounded-xl border border-slate-200 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 transition-all font-medium text-slate-700" placeholder="juan@ejemplo.com" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Contraseña</label>
            <input type="password" value={password} onChange={handlePwdChange} className="w-full p-4 bg-slate-50 rounded-xl border border-slate-200 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 transition-all font-medium text-slate-700" placeholder="Mínimo 8 caracteres" />
            <div className="flex gap-1 mt-2 h-1">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className={`flex-1 rounded-full transition-all duration-300 ${pwdStrength >= i ? (pwdStrength < 3 ? 'bg-orange-400' : 'bg-green-500') : 'bg-slate-200'}`}></div>
              ))}
            </div>
            <p className="text-xs text-slate-400 mt-1 text-right">
              {pwdStrength === 0 ? 'Vacía' : pwdStrength < 3 ? 'Débil' : 'Fuerte'}
            </p>
          </div>
        </div>

        <div className="mt-10">
          <Button fullWidth onClick={() => register(email, password, name)} disabled={!email || !password || !name}>
            Registrarme
          </Button>
          <div className="text-center mt-6">
            <span className="text-slate-500 text-sm">¿Ya tienes cuenta? </span>
            <button onClick={() => setView('LOGIN')} className="text-teal-600 font-bold text-sm hover:underline">Inicia Sesión</button>
          </div>
        </div>
      </div>
    </div>
  );
};