import React from 'react';
import { useApp } from '../../context/AppContext';
import { Button } from '../shared/Button';

export const SplashView: React.FC = () => {
  const { setView } = useApp();
  return (
    <div className="h-screen bg-slate-900 flex flex-col items-center justify-center p-8 relative overflow-hidden">
      <div className="absolute top-0 left-0 w-full h-full bg-[url('https://images.unsplash.com/photo-1579621970563-ebec7560ff3e?q=80&w=2070&auto=format&fit=crop')] bg-cover bg-center opacity-10"></div>
      <div className="z-10 text-center space-y-6">
        <div className="w-24 h-24 bg-teal-500 rounded-3xl flex items-center justify-center mx-auto shadow-2xl shadow-teal-500/50 mb-4 animate-bounce-slow">
          <i className="fa-solid fa-wallet text-4xl text-white"></i>
        </div>
        <h1 className="text-4xl font-bold text-white tracking-tight">
          MiPlata<span className="text-teal-400">Hoy</span>
        </h1>
        <p className="text-slate-400 text-lg max-w-xs mx-auto leading-relaxed">
          Simplifica tus finanzas y toma el control de tu dinero con ayuda de la IA.
        </p>
      </div>
      <div className="absolute bottom-10 left-0 w-full px-8 space-y-3 z-10">
        <Button fullWidth onClick={() => setView('LOGIN')}>
          Iniciar Sesión
        </Button>
        <Button fullWidth variant="outline" className="!bg-white/5 !border-white/10 !text-white hover:!bg-white/10" onClick={() => setView('REGISTER')}>
          Crear Cuenta
        </Button>
      </div>
    </div>
  );
};