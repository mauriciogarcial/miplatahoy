import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Button } from '../shared/Button';

export const LoginView: React.FC = () => {
  const { setView, login } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  return (
    <div className="h-screen bg-white p-6 flex flex-col">
      <div className="flex-1 flex flex-col justify-center max-w-sm mx-auto w-full">
        <div className="text-center mb-10">
          <div className="w-16 h-16 bg-teal-100 text-teal-600 rounded-2xl flex items-center justify-center mx-auto mb-4 text-2xl">
            <i className="fa-solid fa-user-lock"></i>
          </div>
          <h2 className="text-2xl font-bold text-slate-800">Bienvenido de nuevo</h2>
          <p className="text-slate-500 mt-2">Ingresa tus datos para continuar</p>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Correo Electrónico</label>
            <div className="relative">
              <i className="fa-solid fa-envelope absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"></i>
              <input 
                type="email" 
                value={email} 
                onChange={e => setEmail(e.target.value)} 
                className="w-full pl-11 pr-4 py-4 bg-slate-50 rounded-xl border border-slate-200 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 transition-all font-medium text-slate-700" 
                placeholder="ejemplo@correo.com" 
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Contraseña</label>
            <div className="relative">
              <i className="fa-solid fa-lock absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"></i>
              <input 
                type="password" 
                value={password} 
                onChange={e => setPassword(e.target.value)} 
                className="w-full pl-11 pr-4 py-4 bg-slate-50 rounded-xl border border-slate-200 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 transition-all font-medium text-slate-700" 
                placeholder="" 
              />
            </div>
            <div className="text-right mt-2">
              <button className="text-sm text-teal-600 font-semibold hover:text-teal-700">¿Olvidaste tu contraseña?</button>
            </div>
          </div>
        </div>

        <div className="mt-8 space-y-4">
          <Button fullWidth onClick={() => login(email, password)} disabled={!email || !password}>
            Iniciar Sesión
          </Button>
          <div className="flex items-center gap-4 my-2">
            <div className="h-px bg-slate-200 flex-1"></div>
            <span className="text-slate-400 text-sm">o</span>
            <div className="h-px bg-slate-200 flex-1"></div>
          </div>
          <Button fullWidth variant="outline" onClick={() => setView('REGISTER')}>
            Crear Cuenta Nueva
          </Button>
        </div>
      </div>
    </div>
  );
};