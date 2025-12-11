import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Button } from '../shared/Button';
import { CATEGORIES } from '../../constants/config';

export const TransactionDetailView: React.FC = () => {
  const { editingTransaction, setEditingTransaction, accounts, updateTransaction, deleteTransaction, formatCurrency, setView } = useApp();
  const [tx, setTx] = useState(editingTransaction);

  if (!tx) return null;

  const handleUpdate = () => {
    updateTransaction(tx);
  };

  const handleDelete = () => {
    if (confirm("¿Estás seguro de que quieres eliminar este movimiento? Esta acción no se puede deshacer.")) {
      deleteTransaction(tx.id);
    }
  };

  const selectedCategory = CATEGORIES.find(c => c.id === tx.categoryId);

  return (
    <div className="h-screen bg-white flex flex-col p-6">
      <div className="flex items-center justify-between mb-8">
        <button onClick={() => { setEditingTransaction(null); setView('HOME'); }} className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center text-slate-600">
          <i className="fa-solid fa-arrow-left"></i>
        </button>
        <h2 className="text-xl font-bold text-slate-800">Detalle del Movimiento</h2>
        <div className="w-10"></div>
      </div>

      <div className="flex-1 space-y-6 overflow-y-auto">
        {/* Amount and Type */}
        <div className="text-center">
          <span className={`text-5xl font-bold ${tx.type === 'EXPENSE' ? 'text-slate-800' : 'text-green-600'}`}>
            {tx.type === 'EXPENSE' ? '-' : '+'} {formatCurrency(tx.amount)}
          </span>
        </div>

        {tx.receiptImage && (
          <div className="text-center">
            <img src={`data:image/jpeg;base64,${tx.receiptImage}`} alt="receipt" className="max-h-60 w-auto inline-block rounded-lg shadow-md" />
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">Descripción</label>
          <input
            type="text"
            value={tx.description}
            onChange={e => setTx({ ...tx, description: e.target.value })}
            className="w-full p-4 bg-slate-50 rounded-xl border border-slate-200 outline-none text-slate-700"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-3">Categoría</label>
          <div className="grid grid-cols-4 gap-3">
            {CATEGORIES.filter(c => tx.type === 'INCOME' ? c.id === 'income' : c.id !== 'income').map(c => (
              <button
                key={c.id}
                onClick={() => setTx({ ...tx, categoryId: c.id, subCategoryId: undefined })}
                className={`flex flex-col items-center gap-2 p-2 rounded-xl border-2 transition-all ${tx.categoryId === c.id ? 'border-teal-500 bg-teal-50' : 'border-transparent hover:bg-slate-50'}`}
              >
                <div className={`w-10 h-10 rounded-full flex items-center justify-center text-lg ${c.color}`}>
                  <i className={`fa-solid ${c.icon}`}></i>
                </div>
                <span className="text-[10px] font-medium text-slate-600 truncate w-full text-center">{c.name}</span>
              </button>
            ))}
          </div>
        </div>

        {selectedCategory?.subCategories && (
          <div className="animate-fade-in">
            <label className="block text-sm font-medium text-slate-700 mb-2">Sub-categoría</label>
            <div className="flex flex-wrap gap-2">
              {selectedCategory.subCategories.map(sc => (
                <button
                  key={sc.id}
                  onClick={() => setTx({ ...tx, subCategoryId: sc.id })}
                  className={`px-4 py-2 rounded-full text-xs font-semibold transition-all ${tx.subCategoryId === sc.id ? 'bg-teal-500 text-white' : 'bg-slate-100 text-slate-600'}`}
                >
                  {sc.name}
                </button>
              ))}
            </div>
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">Cuenta</label>
          <select
            value={tx.accountId}
            onChange={e => setTx({ ...tx, accountId: e.target.value })}
            className="w-full p-4 bg-slate-50 rounded-xl border border-slate-200 outline-none text-slate-700 appearance-none"
          >
            {accounts.map(acc => <option key={acc.id} value={acc.id}>{acc.name}</option>)}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">Fecha</label>
          <input
            type="date"
            value={tx.date.split('T')[0]}
            onChange={e => setTx({ ...tx, date: new Date(e.target.value).toISOString() })}
            className="w-full p-4 bg-slate-50 rounded-xl border border-slate-200 outline-none text-slate-700"
          />
        </div>
      </div>

      <div className="pt-6 space-y-3">
        <Button fullWidth onClick={handleUpdate}>Guardar Cambios</Button>
        <Button fullWidth variant="danger" onClick={handleDelete}>Eliminar Movimiento</Button>
      </div>
    </div>
  );
};