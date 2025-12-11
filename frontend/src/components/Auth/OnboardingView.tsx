import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Button } from '../shared/Button';

export const OnboardingView: React.FC = () => {
  const { user, updateUser, completeOnboarding } = useApp();
  const [step, setStep] = useState(1);
  const [apiKey, setApiKey] = useState('');

  const handleNext = () => setStep(step + 1);

  return (
    <div className="h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-center">
      {step === 1 && (
        <div className="animate-fade-in max-w-xs w-full">
          <div className="w-20 h-20 bg-teal-100 text-teal-600 rounded-full flex items-center justify-center mx-auto mb-6 text-3xl shadow-sm">
            <i className="fa-solid fa-hand-sparkles"></i>
          </div>
          <h2 className="text-2xl font-bold text-slate-800 mb-2">¡Hola, {user?.name?.split(' ')[0]}!</h2>
          <p className="text-slate-500 mb-8">Vamos a configurar tu cuenta para que saques el máximo provecho.</p>
          <Button fullWidth onClick={handleNext}>Comenzar</Button>
        </div>
      )}

      {step === 2 && (
        <div className="animate-fade-in max-w-xs w-full">
          <div className="w-16 h-16 bg-indigo-100 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-6 text-2xl shadow-sm">
            <i className="fa-solid fa-wand-magic-sparkles"></i>
          </div>
          <h2 className="text-xl font-bold text-slate-800 mb-2">Activa tu Asesor IA</h2>
          <p className="text-slate-500 text-sm mb-6">Para que la IA te de consejos y analice tus gastos, necesitamos tu API Key de Google Gemini.</p>
          
          <div className="text-left bg-white p-4 rounded-xl shadow-sm border border-slate-200 mb-6">
            <label className="block text-xs font-bold text-slate-600 uppercase tracking-wide mb-2">Gemini API Key</label>
            <input 
              type="text" 
              value={apiKey} 
              onChange={e => setApiKey(e.target.value)} 
              className="w-full p-2 bg-slate-50 rounded-lg border border-slate-200 text-sm outline-none focus:border-indigo-500" 
              placeholder="Pegar llave aquí..." 
            />
            <p className="text-[10px] text-slate-400 mt-2">Puedes obtenerla gratis en Google AI Studio. Si no la tienes ahora, puedes agregarla después en configuración.</p>
          </div>

          <div className="space-y-3">
            <Button fullWidth onClick={() => { 
              if(apiKey) updateUser({ apiKey }); 
              handleNext(); 
            }}>
              {apiKey ? 'Guardar y Continuar' : 'Omitir por ahora'}
            </Button>
            {apiKey && <button onClick={handleNext} className="text-slate-400 text-sm font-medium">Omitir</button>}
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="animate-fade-in max-w-xs w-full">
           <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-6 text-3xl shadow-sm animate-pulse-slow">
            <i className="fa-solid fa-check"></i>
          </div>
          <h2 className="text-2xl font-bold text-slate-800 mb-2">¡Todo listo!</h2>
          <p className="text-slate-500 mb-8">Ya puedes empezar a registrar tus gastos y ver cómo rinde tu dinero.</p>
          <Button fullWidth onClick={completeOnboarding}>Ir a mi Dashboard</Button>
        </div>
      )}
      
      <div className="fixed bottom-10 flex gap-2">
        {[1, 2, 3].map(i => (
          <div key={i} className={`h-2 rounded-full transition-all duration-300 ${step === i ? 'w-8 bg-teal-500' : 'w-2 bg-slate-300'}`}></div>
        ))}
      </div>
    </div>
  );
};