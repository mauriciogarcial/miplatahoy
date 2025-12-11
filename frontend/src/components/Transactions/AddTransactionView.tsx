import React, { useState, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import { Button } from '../shared/Button';
import { aiService } from '../../services/geminiService';
import { fileToBase64 } from '../../utils/formatters';
import { CATEGORIES, ACCOUNT_TYPES } from '../../constants/config';

export const AddTransactionView: React.FC = () => {
  const { setView, addTransaction, accounts, user } = useApp();
  const [step, setStep] = useState(1);
  const [type, setType] = useState<'INCOME' | 'EXPENSE'>('EXPENSE');
  const [amountStr, setAmountStr] = useState('0');
  const [desc, setDesc] = useState('');
  const [naturalInput, setNaturalInput] = useState('');
  const [categoryId, setCategoryId] = useState('other');
  const [subCategoryId, setSubCategoryId] = useState<string | undefined>(undefined);
  const [accountId, setAccountId] = useState(accounts[0]?.id || '');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isRecurring, setIsRecurring] = useState(false);
  const [frequency, setFrequency] = useState<'WEEKLY' | 'BIWEEKLY' | 'MONTHLY'>('MONTHLY');
  const [receiptImage, setReceiptImage] = useState<string | null>(null);
  const receiptInputRef = useRef<HTMLInputElement>(null);

  const handleAIParse = async () => {
    if (!naturalInput.trim()) return;
    setIsProcessing(true);
    const result = await aiService.parseTransactionFromText(naturalInput);
    setIsProcessing(false);

    if (result) {
      setAmountStr(result.amount.toString());
      setType(result.type);
      setDesc(result.description);
      setStep(2);
    } else {
      alert("No pudimos entender eso. Por favor, intenta de nuevo o ingresa el monto manualmente.");
    }
  };

  const handleNext = async () => {
    if (step === 1) {
      if (parseFloat(amountStr) === 0) return;
      setStep(2);
    } else {
      setIsProcessing(true);
      let finalCat: { categoryId: string; subCategoryId?: string; } = { categoryId, subCategoryId };
      if (desc && categoryId === 'other') {
        finalCat = await aiService.categorizeTransaction(desc);
      }

      await addTransaction({
        amount: parseInt(amountStr),
        type,
        description: desc || (type === 'EXPENSE' ? 'Gasto general' : 'Ingreso'),
        categoryId: finalCat.categoryId,
        subCategoryId: finalCat.subCategoryId,
        accountId,
        date: new Date().toISOString(),
        isRecurring: isRecurring,
        frequency: isRecurring ? frequency : undefined,
        receiptImage: receiptImage || undefined,
      });
      setIsProcessing(false);
    }
  };

  const handleReceiptUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      fileToBase64(file).then(setReceiptImage);
    }
  };

  const analyzeReceipt = async () => {
    if (!receiptImage) return;
    setIsProcessing(true);
    const result = await aiService.analyzeReceiptImage(receiptImage, 'image/jpeg');
    setIsProcessing(false);

    if (result) {
      setAmountStr(result.amount.toString());
      setDesc(result.description);
      setCategoryId(result.categoryId);
      setSubCategoryId(result.subCategoryId);
      setStep(2);
    } else {
      alert("No pudimos leer el recibo. Por favor, ingresa los datos manualmente.");
    }
  };

  return (
    <div className="h-screen bg-white flex flex-col">
      <div className="p-4 flex items-center justify-between">
        <button onClick={() => step === 1 ? setView('HOME') : setStep(1)} className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center text-slate-600">
          <i className="fa-solid fa-arrow-left"></i>
        </button>
        <span className="font-semibold text-slate-500">
          {step === 1 ? 'Nuevo Movimiento' : 'Detalles'}
        </span>
        <div className="w-10"></div>
      </div>

      {step === 1 && (
        <div className="flex-1 flex flex-col">
          <div className="p-6">
            <label className="block text-sm font-medium text-slate-700 mb-2">Describe tu movimiento</label>
            <textarea
              value={naturalInput}
              onChange={e => setNaturalInput(e.target.value)}
              className="w-full p-4 bg-slate-50 rounded-xl border border-slate-200 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 outline-none transition-all resize-none"
              placeholder="Ej: Café con pan por 8.500"
              rows={2}
            ></textarea>
            <Button
              fullWidth
              onClick={handleAIParse}
              disabled={isProcessing || !naturalInput || !user?.apiKey}
              className="mt-4"
              title={!user?.apiKey ? "Agrega tu API Key en Configuración para usar la IA" : ""}
            >
              {isProcessing && naturalInput ? <i className="fa-solid fa-circle-notch fa-spin"></i> : <><i className="fa-solid fa-wand-magic-sparkles"></i> Analizar con IA</>}
            </Button>

            <input type="file" accept="image/*" ref={receiptInputRef} onChange={handleReceiptUpload} className="hidden" />
            <Button fullWidth variant="outline" onClick={() => receiptInputRef.current?.click()} className="mt-2">
              <i className="fa-solid fa-receipt"></i> Adjuntar Recibo
            </Button>
            {receiptImage && (
              <div className="mt-4 text-center animate-fade-in">
                <img src={`data:image/jpeg;base64,${receiptImage}`} alt="preview" className="rounded-lg max-h-24 mx-auto mb-2" />
                <Button
                  onClick={analyzeReceipt}
                  disabled={isProcessing || !user?.apiKey}
                  className="!py-2 !px-4 !text-sm"
                  title={!user?.apiKey ? "Agrega tu API Key en Configuración para usar la IA" : ""}
                >
                  {isProcessing ? <i className="fa-solid fa-circle-notch fa-spin"></i> : <><i className="fa-solid fa-microchip"></i> Analizar Recibo con IA</>}
                </Button>
              </div>
            )}
          </div>

          <div className="relative flex py-2 items-center px-6">
            <div className="flex-grow border-t border-slate-200"></div>
            <span className="flex-shrink mx-4 text-slate-400 text-sm font-semibold">ó ingresa manualmente</span>
            <div className="flex-grow border-t border-slate-200"></div>
          </div>

          <div className="flex-1 flex flex-col items-center p-6 pt-2">
            <div className="flex bg-slate-100 p-1 rounded-2xl mb-6 w-full max-w-xs">
              <button
                onClick={() => setType('EXPENSE')}
                className={`flex-1 py-3 rounded-xl text-sm font-bold transition-all ${type === 'EXPENSE' ? 'bg-white text-red-500 shadow-sm' : 'text-slate-400'}`}
              >
                Gasto
              </button>
              <button
                onClick={() => setType('INCOME')}
                className={`flex-1 py-3 rounded-xl text-sm font-bold transition-all ${type === 'INCOME' ? 'bg-white text-green-500 shadow-sm' : 'text-slate-400'}`}
              >
                Ingreso
              </button>
            </div>

            <div className="text-center">
              <span className={`text-4xl font-bold ${type === 'EXPENSE' ? 'text-slate-800' : 'text-green-600'}`}>
                $ {parseInt(amountStr).toLocaleString('es-CO')}
              </span>
            </div>
          </div>

          <div className="bg-slate-50 rounded-t-[2rem] p-6 pb-8">
            <div className="grid grid-cols-3 gap-4 mb-6">
              {[...Array(9).keys()].map(n => n + 1).map(n => (
                <button key={n} onClick={() => setAmountStr(p => p === '0' ? String(n) : p + n)} className="h-16 rounded-2xl bg-white text-2xl font-bold text-slate-700 shadow-sm active:bg-slate-100">
                  {n}
                </button>
              ))}
              <div className="h-16"></div>
              <button onClick={() => setAmountStr(p => p === '0' ? '0' : p + '0')} className="h-16 rounded-2xl bg-white text-2xl font-bold text-slate-700 shadow-sm active:bg-slate-100">
                0
              </button>
              <button onClick={() => setAmountStr(p => p.length > 1 ? p.slice(0, -1) : '0')} className="h-16 rounded-2xl bg-slate-200 text-xl text-slate-600 shadow-sm active:bg-slate-300">
                <i className="fa-solid fa-delete-left"></i>
              </button>
            </div>
            <Button fullWidth onClick={handleNext} disabled={parseInt(amountStr) === 0}>Continuar</Button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="flex-1 flex flex-col p-6 overflow-y-auto">
          <div className="flex-1 space-y-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Descripción</label>
              <input
                type="text"
                value={desc}
                onChange={e => setDesc(e.target.value)}
                className="w-full p-4 bg-slate-50 rounded-xl border border-slate-200 outline-none text-slate-700"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-3">Categoría</label>
              <div className="grid grid-cols-4 gap-3">
                {CATEGORIES.filter(c => type === 'INCOME' ? c.id === 'income' : c.id !== 'income').map(c => (
                  <button
                    key={c.id}
                    onClick={() => { setCategoryId(c.id); setSubCategoryId(undefined); }}
                    className={`flex flex-col items-center gap-2 p-2 rounded-xl border-2 transition-all ${categoryId === c.id ? 'border-teal-500 bg-teal-50' : 'border-transparent hover:bg-slate-50'}`}
                  >
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center text-lg ${c.color}`}>
                      <i className={`fa-solid ${c.icon}`}></i>
                    </div>
                    <span className="text-[10px] font-medium text-slate-600 truncate w-full text-center">{c.name}</span>
                  </button>
                ))}
              </div>
            </div>

            {CATEGORIES.find(c => c.id === categoryId)?.subCategories && (
              <div className="animate-fade-in">
                <label className="block text-sm font-medium text-slate-700 mb-2">Sub-categoría</label>
                <div className="flex flex-wrap gap-2">
                  {CATEGORIES.find(c => c.id === categoryId)!.subCategories!.map(sc => (
                    <button
                      key={sc.id}
                      onClick={() => setSubCategoryId(sc.id)}
                      className={`px-4 py-2 rounded-full text-xs font-semibold transition-all ${subCategoryId === sc.id ? 'bg-teal-500 text-white' : 'bg-slate-100 text-slate-600'}`}
                    >
                      {sc.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Cuenta</label>
              <div className="space-y-2">
                {accounts.map(acc => (
                  <button
                    key={acc.id}
                    onClick={() => setAccountId(acc.id)}
                    className={`w-full flex items-center justify-between p-4 rounded-xl border transition-all ${accountId === acc.id ? 'border-teal-500 bg-teal-50 ring-1 ring-teal-500' : 'border-slate-200 bg-white'}`}
                  >
                    <div className="flex items-center gap-3">
                      <i className={`fa-solid ${ACCOUNT_TYPES[acc.type].icon} text-slate-400`}></i>
                      <span className="font-medium text-slate-700">{acc.name}</span>
                    </div>
                    {accountId === acc.id && <i className="fa-solid fa-check text-teal-500"></i>}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">¿Es recurrente?</label>
              <div className="flex items-center justify-between bg-slate-50 p-3 rounded-xl">
                <span className="font-medium text-slate-600">Hacer este movimiento recurrente</span>
                <button
                  onClick={() => setIsRecurring(!isRecurring)}
                  className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${isRecurring ? 'bg-teal-500' : 'bg-slate-200'}`}
                >
                  <span className={`inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${isRecurring ? 'translate-x-5' : 'translate-x-0'}`} />
                </button>
              </div>
            </div>

            {isRecurring && (
              <div className="animate-fade-in">
                <label className="block text-sm font-medium text-slate-700 mb-2">Frecuencia</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['WEEKLY', 'BIWEEKLY', 'MONTHLY'] as const).map(freq => (
                    <button
                      key={freq}
                      onClick={() => setFrequency(freq)}
                      className={`py-3 rounded-xl text-sm font-semibold transition-all ${frequency === freq ? 'bg-teal-500 text-white shadow' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                    >
                      {freq === 'WEEKLY' ? 'Semanal' : freq === 'BIWEEKLY' ? 'Quincenal' : 'Mensual'}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Fecha</label>
              <input type="date" className="w-full p-4 bg-slate-50 rounded-xl border border-slate-200 outline-none text-slate-700" defaultValue={new Date().toISOString().split('T')[0]} />
            </div>
          </div>

          <div className="pt-4">
            <Button fullWidth onClick={handleNext} disabled={isProcessing}>
              {isProcessing ? <i className="fa-solid fa-circle-notch fa-spin"></i> : 'Guardar Movimiento'}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};