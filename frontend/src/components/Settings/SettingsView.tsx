import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Button } from '../shared/Button';
import { Account } from '../../types/transaction.types';
import { ACCOUNT_TYPES } from '../../constants/config';

export const SettingsView: React.FC = () => {
  const { user, logout, setView, accounts, addAccount, formatCurrency, updateUser, setToast } = useApp();
  const [isAdding, setIsAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [newBalance, setNewBalance] = useState('');
  const [newType, setNewType] = useState<Account['type']>('CASH');
  const [apiKey, setApiKey] = useState(user?.apiKey || '');

  const handleAdd = () => {
    if (!newName) return;
    addAccount({
      name: newName,
      balance: parseInt(newBalance) || 0,
      type: newType
    });
    setIsAdding(false);
    setNewName('');
    setNewBalance('');
    setNewType('CASH');
  };

  const handleSaveApiKey = () => {
    updateUser({ apiKey });
    setToast("¡Clave API guardada!");
  };

  const handleResetData = () => {
    const confirmation = confirm('¿Estás seguro de que quieres borrar todas tus cuentas y transacciones? Tu usuario no se eliminará. Esta acción no se puede deshacer.');
    if (confirmation) {
      localStorage.removeItem('mph_accounts');
      localStorage.removeItem('mph_transactions');
      window.location.reload();
    }
  };

  const handleDeleteAccount = () => {
    const confirmation = prompt('Esta acción es irreversible y eliminará todos tus datos. Escribe "ELIMINAR" para confirmar.');
    if (confirmation === 'ELIMINAR') {
      localStorage.clear();
      logout();
    } else if (confirmation !== null) {
      alert('La confirmación no es correcta. Tu cuenta no ha sido eliminada.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6 pb-24">
      <div className="flex items-center gap-4 mb-8">
        <button onClick={() => setView('HOME')} className="w-10 h-10 rounded-full bg-white shadow-sm flex items-center justify-center text-slate-600">
          <i className="fa-solid fa-arrow-left"></i>
        </button>
        <h2 className="text-2xl font-bold text-slate-800">Configuración</h2>
      </div>

      {/* User Account Section */}
      <div className="bg-white p-5 rounded-2xl shadow-sm mb-6">
        <h3 className="font-bold text-slate-800 text-lg mb-4">Cuenta</h3>
        <div className="space-y-2">
          <div className="flex justify-between items-center text-sm">
            <span className="text-slate-500">Correo</span>
            <span className="font-semibold text-slate-700">{user?.email}</span>
          </div>
          <button className="text-teal-600 font-semibold text-sm w-full text-left pt-2">Cambiar contraseña</button>
        </div>
      </div>

      {/* AI Section */}
      <div className="bg-white p-5 rounded-2xl shadow-sm mb-6">
        <h3 className="font-bold text-slate-800 text-lg mb-4">Inteligencia Artificial</h3>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Tu Gemini API Key</label>
          <input 
            type="password" 
            value={apiKey} 
            onChange={(e) => setApiKey(e.target.value)} 
            className="w-full p-3 bg-slate-50 rounded-xl border border-slate-200 outline-none focus:border-teal-500" 
            placeholder="Pega tu clave aquí" 
          />
          <Button onClick={handleSaveApiKey} className="mt-3 w-full !py-2.5 text-sm">Guardar Clave</Button>
        </div>
      </div>

      {/* Pockets/Accounts Section */}
      <div className="bg-white p-5 rounded-2xl shadow-sm mb-6">
        <h3 className="font-bold text-slate-800 text-lg mb-4">Mis Bolsillos</h3>
        <div className="space-y-3">
          {accounts.map(acc => (
            <div key={acc.id} className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center text-lg ${ACCOUNT_TYPES[acc.type].color}`}>
                  <i className={`fa-solid ${ACCOUNT_TYPES[acc.type].icon}`}></i>
                </div>
                <div>
                  <h4 className="font-bold text-slate-800 text-sm">{acc.name}</h4>
                  <p className="text-xs text-slate-400">{ACCOUNT_TYPES[acc.type].label}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="font-bold text-slate-800 text-sm">{formatCurrency(acc.balance)}</p>
                <button className="text-xs text-teal-600 font-medium">Editar</button>
              </div>
            </div>
          ))}
        </div>

        {/* Add Account Form */}
        {isAdding ? (
          <div className="mt-6 pt-4 border-t border-slate-100">
            <h4 className="font-bold text-slate-800 mb-3 text-sm">Nuevo Bolsillo</h4>
            <div className="space-y-3">
              <input 
                className="w-full p-3 bg-slate-50 rounded-xl border border-slate-200 outline-none focus:border-teal-500" 
                placeholder="Nombre (ej. Ahorros Viaje)" 
                value={newName} 
                onChange={e => setNewName(e.target.value)} 
              />
              <input 
                className="w-full p-3 bg-slate-50 rounded-xl border border-slate-200 outline-none focus:border-teal-500" 
                placeholder="Saldo Inicial" 
                type="number" 
                value={newBalance} 
                onChange={e => setNewBalance(e.target.value)} 
              />
              <select 
                className="w-full p-3 bg-slate-50 rounded-xl border border-slate-200 outline-none" 
                value={newType} 
                onChange={e => setNewType(e.target.value as any)} 
              >
                {Object.entries(ACCOUNT_TYPES).map(([key, val]) => (
                  <option key={key} value={key}>{val.label}</option>
                ))}
              </select>
              <div className="flex gap-2 pt-2">
                <Button variant="outline" className="flex-1 !py-2.5" onClick={() => setIsAdding(false)}>Cancelar</Button>
                <Button className="flex-1 !py-2.5" onClick={handleAdd}>Guardar</Button>
              </div>
            </div>
          </div>
        ) : (
          <button 
            onClick={() => setIsAdding(true)} 
            className="mt-4 w-full py-3 border-2 border-dashed border-slate-300 rounded-2xl text-slate-400 font-semibold hover:bg-white hover:border-teal-400 hover:text-teal-500 transition-all text-sm"
          >
            + Agregar otro bolsillo
          </button>
        )}
      </div>

      {/* Actions Section */}
      <div className="bg-white p-3 rounded-2xl shadow-sm">
        <div className="space-y-1">
          <button onClick={handleResetData} className="w-full text-left text-blue-600 font-semibold p-3 rounded-lg hover:bg-blue-50 text-sm">Reiniciar datos de la app</button>
          <button className="w-full text-left text-slate-700 font-medium p-3 rounded-lg hover:bg-slate-50 text-sm">Centro de Ayuda</button>
          <button className="w-full text-left text-slate-700 font-medium p-3 rounded-lg hover:bg-slate-50 text-sm">Privacidad</button>
          <button onClick={logout} className="w-full text-left text-orange-600 font-semibold p-3 rounded-lg hover:bg-orange-50 text-sm">Cerrar sesión</button>
          <button onClick={handleDeleteAccount} className="w-full text-left text-red-600 font-semibold p-3 rounded-lg hover:bg-red-50 text-sm mt-1">Eliminar mi cuenta</button>
        </div>
      </div>
    </div>
  );
};