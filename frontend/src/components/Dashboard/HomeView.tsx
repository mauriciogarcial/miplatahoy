import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Button } from '../shared/Button';
import { CATEGORIES, ACCOUNT_TYPES } from '../../constants/config';

export const HomeView: React.FC = () => {
  const { 
    user, totalBalance, transactions, coachTip, 
    handleTransactionClick, setShowAccounts, setView, showAccounts, accounts, isCoachTipVisible,
    formatCurrency, setEditingTransaction
  } = useApp() as any; // Using any temporarily to bypass missing types in context for this view specific props if any

  // Redefine internal state if not in context (it was in index_old.tsx)
  // Actually HomeView needs to handle showAccounts and isCoachTipVisible if they are local state
  const [internalShowAccounts, setInternalShowAccounts] = useState(false);
  const [internalIsCoachTipVisible, setInternalIsCoachTipVisible] = useState(true);
  
  const handleTxClick = (tx: any) => {
    setEditingTransaction(tx);
    setView('TRANSACTION_DETAIL');
  };

  return (
    <div className="h-screen bg-slate-50 flex flex-col relative overflow-hidden">
      {/* Header Background */}
      <div className="absolute top-0 left-0 w-full h-80 bg-teal-600 rounded-b-[3rem] shadow-xl z-0">
        <div className="absolute top-0 left-0 w-full h-full bg-[url('https://images.unsplash.com/photo-1557683316-973673baf926?q=80&w=2029&auto=format&fit=crop')] opacity-10 bg-cover bg-center"></div>
      </div>

      {/* Main Content */}
      <div className="relative z-10 flex-1 flex flex-col p-6 h-full">
        {/* Header */}
        <div className="flex justify-between items-center text-white mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center border-2 border-white/30">
              <span className="font-bold text-lg">{user?.name?.charAt(0)}</span>
            </div>
            <div>
              <p className="text-teal-100 text-xs font-medium">Buenos días,</p>
              <h2 className="font-bold text-lg leading-tight">{user?.name?.split(' ')[0]}</h2>
            </div>
          </div>
          <button onClick={() => setView('SETTINGS')} className="w-10 h-10 rounded-full bg-white/10 backdrop-blur-sm flex items-center justify-center hover:bg-white/20 transition-all">
            <i className="fa-solid fa-gear"></i>
          </button>
        </div>

        {/* Balance Card */}
        <div className="bg-white rounded-3xl p-6 shadow-xl shadow-slate-200/50 mb-6 transform hover:scale-[1.02] transition-transform duration-300">
          <div className="flex justify-between items-start mb-2">
            <div>
              <p className="text-slate-400 text-sm font-medium">Balance Total</p>
              <h1 className="text-4xl font-black text-slate-800 tracking-tight mt-1">
                {formatCurrency(totalBalance)}
              </h1>
            </div>
            <div className="bg-green-100 text-green-600 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1">
              <i className="fa-solid fa-arrow-trend-up"></i>
              <span>+2.4%</span>
            </div>
          </div>
          <div className="h-px bg-slate-100 my-4"></div>
          <div className="flex justify-between items-center">
            <div className="flex -space-x-2">
              {accounts.slice(0, 3).map((acc: any) => (
                <div key={acc.id} className={`w-8 h-8 rounded-full border-2 border-white flex items-center justify-center text-xs text-white ${ACCOUNT_TYPES[acc.type].color.split(' ')[1].replace('bg-', 'bg-')}`}>
                  <i className={`fa-solid ${ACCOUNT_TYPES[acc.type].icon}`}></i>
                </div>
              ))}
              {accounts.length > 3 && (
                <div className="w-8 h-8 rounded-full border-2 border-white bg-slate-100 flex items-center justify-center text-xs text-slate-500 font-bold">
                  +{accounts.length - 3}
                </div>
              )}
            </div>
            <button onClick={() => setInternalShowAccounts(true)} className="text-teal-600 text-sm font-bold hover:text-teal-700 flex items-center gap-1">
              Ver Mis Bolsillos <i className="fa-solid fa-chevron-right text-xs"></i>
            </button>
          </div>
        </div>

        {/* AI Coach Tip */}
        {internalIsCoachTipVisible && (
          <div className="bg-indigo-600 rounded-2xl p-4 shadow-lg shadow-indigo-200 text-white mb-6 relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-10 -mt-10 blur-2xl"></div>
            <div className="relative z-10">
              <div className="flex justify-between items-start mb-2">
                <div className="flex items-center gap-2">
                  <i className="fa-solid fa-wand-magic-sparkles text-yellow-300 animate-pulse"></i>
                  <h3 className="font-bold text-sm">Tip de tu Coach Financiero</h3>
                </div>
                <button onClick={() => setInternalIsCoachTipVisible(false)} className="text-indigo-200 hover:text-white">
                  <i className="fa-solid fa-xmark"></i>
                </button>
              </div>
              <p className="text-indigo-100 text-sm leading-relaxed">{coachTip}</p>
            </div>
          </div>
        )}

        {/* Transactions List */}
        <div className="flex-1 bg-white rounded-t-[2.5rem] p-6 shadow-inner overflow-hidden flex flex-col">
          <div className="flex justify-between items-center mb-6">
            <h3 className="font-bold text-slate-800 text-lg">Movimientos Recientes</h3>
            <button className="text-teal-500 text-sm font-semibold hover:text-teal-600">Ver todo</button>
          </div>
          
          <div className="flex-1 overflow-y-auto space-y-4 pr-2 pb-20 scrollbar-hide">
            {transactions.length === 0 ? (
              <div className="text-center py-10 text-slate-400">
                <i className="fa-solid fa-receipt text-4xl mb-3 opacity-30"></i>
                <p>No tienes movimientos aún</p>
              </div>
            ) : (
              transactions.map((tx: any) => {
                const category = CATEGORIES.find(c => c.id === tx.categoryId);
                return (
                  <div key={tx.id} onClick={() => handleTxClick(tx)} className="flex items-center justify-between p-4 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer group border border-transparent hover:border-slate-100">
                    <div className="flex items-center gap-4">
                      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-xl shadow-sm group-hover:scale-110 transition-transform ${category?.color || 'bg-gray-100 text-gray-600'}`}>
                        <i className={`fa-solid ${category?.icon || 'fa-circle'}`}></i>
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-800">{tx.description}</h4>
                        <p className="text-xs text-slate-400 font-medium mt-0.5">{new Date(tx.date).toLocaleDateString()}</p>
                      </div>
                    </div>
                    <span className={`font-bold ${tx.type === 'EXPENSE' ? 'text-slate-800' : 'text-green-500'}`}>
                      {tx.type === 'EXPENSE' ? '-' : '+'} {formatCurrency(tx.amount)}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* FAB - Add Transaction */}
      <button 
        onClick={() => setView('ADD_TRANSACTION')}
        className="absolute bottom-6 right-6 w-16 h-16 bg-teal-600 text-white rounded-full shadow-2xl shadow-teal-600/40 flex items-center justify-center text-2xl hover:scale-110 active:scale-95 transition-all z-20"
      >
        <i className="fa-solid fa-plus"></i>
      </button>

      {/* Accounts Bottom Sheet */}
      {internalShowAccounts && (
        <div className="fixed inset-0 z-50 flex items-end">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setInternalShowAccounts(false)}></div>
          <div className="bg-white w-full rounded-t-[2.5rem] p-8 relative animate-slide-up max-h-[80vh] overflow-y-auto">
            <div className="w-12 h-1.5 bg-slate-200 rounded-full mx-auto mb-8"></div>
            <h3 className="font-bold text-2xl text-slate-800 mb-6">Mis Bolsillos</h3>
            <div className="space-y-4">
              {accounts.map((acc: any) => (
                <div key={acc.id} className="p-5 rounded-2xl border border-slate-100 bg-slate-50 flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className={`w-12 h-12 rounded-full flex items-center justify-center text-xl ${ACCOUNT_TYPES[acc.type].color}`}>
                      <i className={`fa-solid ${ACCOUNT_TYPES[acc.type].icon}`}></i>
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-800">{acc.name}</h4>
                      <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">{ACCOUNT_TYPES[acc.type].label}</p>
                    </div>
                  </div>
                  <span className="font-bold text-slate-800 text-lg">{formatCurrency(acc.balance)}</span>
                </div>
              ))}
            </div>
            <div className="mt-8">
              <Button fullWidth onClick={() => { setInternalShowAccounts(false); setView('SETTINGS'); }}>
                Gestionar Cuentas
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};