import React, { useState, useEffect, createContext, useContext, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { supabase } from './src/supabase';
import { GoogleGenAI, Type } from "@google/genai";

// --- Types & Constants ---

type ViewState = 'SPLASH' | 'LOGIN' | 'REGISTER' | 'ONBOARDING' | 'HOME' | 'ADD_TRANSACTION' | 'SETTINGS' | 'TRANSACTION_DETAIL';

interface User {
  id: string;  // NUEVO: Agregar esta li�nea
  email: string;
  name: string;
  onboardingComplete: boolean;
  apiKey?: string;
}

interface Account {
  id: string;
  name: string;
  type: 'CASH' | 'BANK' | 'NEQUI' | 'DAVIPLATA' | 'OTHER';
  balance: number;
}

interface Transaction {
  id: string;
  amount: number;
  type: 'INCOME' | 'EXPENSE';
  categoryId: string;
  subCategoryId?: string;
  accountId: string;
  date: string; // ISO string
  description: string;
  isRecurring?: boolean;
  frequency?: 'WEEKLY' | 'BIWEEKLY' | 'MONTHLY';
  receiptImage?: string; // base64
}

interface SubCategory {
  id: string;
  name: string;
}

interface Category {
  id: string;
  name: string;
  icon: string;
  color: string;
  subCategories?: SubCategory[];
}


const CATEGORIES: Category[] = [
  { id: 'food', name: 'Alimentación', icon: 'fa-utensils', color: 'bg-orange-100 text-orange-600', subCategories: [{ id: 'groceries', name: 'Mercado' }, { id: 'restaurants', name: 'Restaurante' }] },
  { id: 'transport', name: 'Transporte', icon: 'fa-bus', color: 'bg-blue-100 text-blue-600', subCategories: [{ id: 'public', name: 'Público' }, { id: 'taxi', name: 'Taxi/App' }] },
  { id: 'housing', name: 'Vivienda', icon: 'fa-house', color: 'bg-indigo-100 text-indigo-600', subCategories: [{ id: 'rent', name: 'Arriendo' }, { id: 'services', name: 'Servicios' }] },
  { id: 'leisure', name: 'Ocio', icon: 'fa-gamepad', color: 'bg-purple-100 text-purple-600', subCategories: [{ id: 'entertainment', name: 'Cine/Shows' }, { id: 'hobbies', name: 'Hobbies' }] },
  { id: 'health', name: 'Salud', icon: 'fa-heart-pulse', color: 'bg-red-100 text-red-600' },
  { id: 'shopping', name: 'Compras', icon: 'fa-bag-shopping', color: 'bg-pink-100 text-pink-600' },
  { id: 'income', name: 'Ingreso', icon: 'fa-money-bill-wave', color: 'bg-green-100 text-green-600' },
  { id: 'other', name: 'Otros', icon: 'fa-shapes', color: 'bg-gray-100 text-gray-600' },
];

const ACCOUNT_TYPES = {
  CASH: { icon: 'fa-wallet', label: 'Efectivo', color: 'text-green-600 bg-green-50' },
  BANK: { icon: 'fa-building-columns', label: 'Banco', color: 'text-blue-600 bg-blue-50' },
  NEQUI: { icon: 'fa-mobile-screen', label: 'Nequi', color: 'text-purple-600 bg-purple-50' },
  DAVIPLATA: { icon: 'fa-mobile-screen', label: 'Daviplata', color: 'text-red-600 bg-red-50' },
  OTHER: { icon: 'fa-piggy-bank', label: 'Otro', color: 'text-gray-600 bg-gray-50' },
};

// --- AI Service ---

class AIService {
  private ai: GoogleGenAI | null = null;
  private hasKey = false;
  private modelId = "gemini-2.5-flash";
  private multimodalModelId = "gemini-flash-latest";

  constructor() {
    // Key will be set dynamically
  }

  setApiKey(key?: string) {
    if (key) {
      this.ai = new GoogleGenAI({ apiKey: key });
      this.hasKey = true;
    } else {
      this.ai = null;
      this.hasKey = false;
    }
  }

  async getCoachTip(transactions: Transaction[], totalBalance: number): Promise<string> {
    if (!this.hasKey || !this.ai) return "Configura tu API Key para recibir consejos personalizados.";

    const recentTx = transactions.slice(0, 10).map(t => ({
      amount: t.amount,
      type: t.type,
      desc: t.description || 'Sin descripción',
      date: t.date
    }));

    const prompt = `
      Act as a friendly, warm financial coach for a user in Colombia (currency COP).
      User Balance: $${totalBalance}.
      Recent Transactions: ${JSON.stringify(recentTx)}.
      
      Give a SINGLE, SHORT sentence (max 20 words) of advice or motivation in Spanish.
      Be casual but helpful. If balance is low, be encouraging. If high, suggest saving.
      Do NOT mention specific dates or IDs.
    `;

    try {
      const response = await this.ai.models.generateContent({
        model: this.modelId,
        contents: prompt,
      });
      return response.text || "¡Sigue así! Cuidar tu dinero es cuidar tu futuro.";
    } catch (e) {
      console.error("AI Error", e);
      return "Hubo un problema con la IA. Revisa tu API Key.";
    }
  }

  async categorizeTransaction(description: string): Promise<{ categoryId: string, subCategoryId?: string }> {
    if (!this.hasKey || !this.ai) return { categoryId: 'other' };

    const categoriesText = CATEGORIES
      .filter(c => c.id !== 'income')
      .map(c => {
        const subCats = c.subCategories ? ` (sub-categories: ${c.subCategories.map(sc => sc.id).join(', ')})` : '';
        return `${c.id}${subCats}`;
      }).join(', ');

    const prompt = `
      Categorize this expense description: "${description}".
      Available categories: ${categoriesText}.
      Return the category and sub-category as a string like "category/subcategory" or just "category" if no sub-category applies.
      If unsure, return 'other'.
    `;

    try {
      const response = await this.ai.models.generateContent({
        model: this.modelId,
        contents: prompt,
      });
      const text = response.text?.trim().toLowerCase() || 'other';
      const [catId, subCatId] = text.split('/');

      const foundCat = CATEGORIES.find(c => c.id === catId);
      if (foundCat) {
        const foundSubCat = foundCat.subCategories?.find(sc => sc.id === subCatId);
        return {
          categoryId: foundCat.id,
          subCategoryId: foundSubCat ? foundSubCat.id : undefined
        };
      }
      return { categoryId: 'other' };
    } catch (e) {
      return { categoryId: 'other' };
    }
  }

  async parseTransactionFromText(text: string): Promise<{ amount: number; type: 'INCOME' | 'EXPENSE'; description: string } | null> {
    if (!this.hasKey || !this.ai) return null;

    const prompt = `
      Analyze the following financial transaction description in Spanish (from Colombia, currency is COP) and extract the amount, type, and a clean description.

      Text: "${text}"

      - "amount" should be a number, without commas or currency symbols.
      - "type" must be either "INCOME" or "EXPENSE".
      - "description" should be a short, clean summary of the transaction.

      Examples:
      - "Pagué 50.000 de la factura de luz" -> { "amount": 50000, "type": "EXPENSE", "description": "Factura de luz" }
      - "café y pan por 8500" -> { "amount": 8500, "type": "EXPENSE", "description": "Café y pan" }
      - "recibí 2.000.000 de salario" -> { "amount": 2000000, "type": "INCOME", "description": "Salario" }
      - "mercado en el éxito 150 mil" -> { "amount": 150000, "type": "EXPENSE", "description": "Mercado en el éxito" }
    `;

    try {
      const response = await this.ai.models.generateContent({
        model: this.modelId,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              amount: { type: Type.NUMBER, description: "The transaction amount as a number." },
              type: { type: Type.STRING, description: "Must be 'INCOME' or 'EXPENSE'." },
              description: { type: Type.STRING, description: "A clean description of the transaction." },
            },
            required: ["amount", "type", "description"]
          }
        }
      });

      const jsonStr = response.text.trim();
      const parsed = JSON.parse(jsonStr);

      if (parsed.amount && parsed.type && parsed.description) {
        return parsed as { amount: number; type: 'INCOME' | 'EXPENSE'; description: string };
      }
      return null;
    } catch (e) {
      console.error("AI Parsing Error", e);
      return null;
    }
  }

  async analyzeReceiptImage(base64Data: string, mimeType: string): Promise<{ amount: number; description: string; categoryId: string, subCategoryId?: string } | null> {
    if (!this.hasKey || !this.ai) return null;

    const imagePart = {
      inlineData: {
        mimeType,
        data: base64Data,
      },
    };

    const textPart = {
      text: `Analyze this receipt image from Colombia. Extract the total amount, a short description (like the merchant name), and suggest a category.
        
        Available categories: ${CATEGORIES.filter(c => c.id !== 'income').map(c => c.id).join(', ')}.
        
        Return a JSON object with "amount", "description", and "categoryId". If you can suggest a sub-category, add "subCategoryId". Example: { "amount": 15000, "description": "Starbucks", "categoryId": "food", "subCategoryId": "restaurants" }. If you can't read the image, return null.`
    };

    try {
      const response = await this.ai.models.generateContent({
        model: this.multimodalModelId,
        contents: { parts: [textPart, imagePart] },
        config: { responseMimeType: "application/json" }
      });
      const parsed = JSON.parse(response.text);
      if (parsed && parsed.amount && parsed.description && parsed.categoryId) {
        return parsed;
      }
      return null;
    } catch (e) {
      console.error("AI Receipt Error", e);
      return null;
    }
  }
}

const aiService = new AIService();

// --- App Context ---
interface AppContextType {
  view: ViewState;
  setView: (v: ViewState) => void;
  user: User | null;
  login: (email: string, password?: string) => Promise<void>;  // ← CAMBIADO: async con password
  register: (email: string, password: string, name: string, apiKey?: string) => Promise<void>;  // ← NUEVO
  logout: () => void;
  updateUser: (data: Partial<User>) => void;
  completeOnboarding: () => void;
  accounts: Account[];
  addAccount: (acc: Omit<Account, 'id'>) => Promise<void>;  // ← CAMBIADO: async
  transactions: Transaction[];
  addTransaction: (tx: Omit<Transaction, 'id'>) => Promise<void>;
  updateTransaction: (tx: Transaction) => Promise<void>;  // ← CAMBIADO: async
  deleteTransaction: (id: string) => Promise<void>;  // ← CAMBIADO: async
  totalBalance: number;
  coachTip: string;
  refreshCoachTip: () => void;
  formatCurrency: (val: number) => string;
  editingTransaction: Transaction | null;
  setEditingTransaction: (tx: Transaction | null) => void;
  toast: string | null;
  setToast: (msg: string | null) => void;
}


const AppContext = createContext<AppContextType | undefined>(undefined);

const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [view, setView] = useState<ViewState>('SPLASH');
  const [user, setUser] = useState<User | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [coachTip, setCoachTip] = useState<string>("Analizando tus finanzas...");
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  // Supabase auth listener
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        fetchProfile(session.user.id);
      } else {
        setUser(null);
        setView('SPLASH');
      }
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        fetchProfile(session.user.id);
      } else {
        setUser(null);
        setAccounts([]);
        setTransactions([]);
        setView('SPLASH');
      }
    });
    return () => subscription.unsubscribe();
  }, []);
  const fetchProfile = async (userId: string) => {
    const { data } = await supabase.from('profiles').select('*').eq('id', userId).single();
    if (data) {
      setUser({
        id: userId,
        email: data.email,
        name: data.name,
        onboardingComplete: data.onboarding_complete,
        apiKey: data.api_key
      });
      fetchData(userId);
    }
  };
  const fetchData = async (userId: string) => {
    const { data: accs } = await supabase.from('accounts').select('*').eq('user_id', userId);
    if (accs) setAccounts(accs.map(a => ({ ...a, type: a.type as any })));
    const { data: txs } = await supabase.from('transactions').select('*').eq('user_id', userId).order('date', { ascending: false });
    if (txs) setTransactions(txs.map(t => ({ ...t, type: t.type as any, frequency: t.frequency as any })));
  };
  useEffect(() => {
    aiService.setApiKey(user?.apiKey);
    if (user?.apiKey) refreshCoachTip();
  }, [user?.apiKey]);
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  // Navigate to appropriate view after login
  useEffect(() => {
    if (user) {
      if (user.onboardingComplete) {
        setView('HOME');
      } else {
        setView('ONBOARDING');
      }
    }
  }, [user]);
  const totalBalance = accounts.reduce((sum, acc) => sum + acc.balance, 0);
  const login = async (email: string, password?: string) => {
    if (!password) return;
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setToast(error.message);
  };
  const register = async (email: string, password: string, name: string, apiKey?: string) => {
    console.log('Iniciando registro para:', email);

    const { data, error } = await supabase.auth.signUp({
      email,
      password
    });

    if (error) {
      console.error('Error en signUp:', error);
      setToast(`Error: ${error.message}`);
      return;
    }

    console.log('Usuario creado en Auth:', data.user?.id);

    if (data.user) {
      // Verificar si el email ya existe
      if (data.user.identities && data.user.identities.length === 0) {
        console.warn(' Email ya existe');
        setToast('Este email ya está registrado. Intenta iniciar sesión.');
        setView('LOGIN');
        return;
      }

      console.log('Insertando perfil en tabla profiles...');
      const { error: profileError } = await supabase.from('profiles').insert({
        id: data.user.id,
        email,
        name,
        onboarding_complete: false,
        api_key: apiKey || null
      });

      if (profileError) {
        console.error(' Error al insertar perfil:', profileError);
        setToast(`Error al crear perfil: ${profileError.message}`);
        return;
      }

      console.log('Perfil creado exitosamente');
      setToast('¡Cuenta creada! Ahora inicia sesión.');
      setView('LOGIN');
    }
  };
  const logout = async () => {
    await supabase.auth.signOut();
  };
  const updateUser = async (data: Partial<User>) => {
    if (!user) return;
    const updates: any = {};
    if (data.name) updates.name = data.name;
    if (data.onboardingComplete !== undefined) updates.onboarding_complete = data.onboardingComplete;
    if (data.apiKey) updates.api_key = data.apiKey;
    await supabase.from('profiles').update(updates).eq('id', user.id);
    setUser({ ...user, ...data });
  };
  const completeOnboarding = async () => {
    if (user) {
      await updateUser({ onboardingComplete: true });
      setView('HOME');
      refreshCoachTip();
    }
  };
  const addAccount = async (acc: Omit<Account, 'id'>) => {
    if (!user) return;
    const { data, error } = await supabase.from('accounts').insert({
      user_id: user.id,
      name: acc.name,
      type: acc.type,
      balance: acc.balance
    }).select().single();
    if (data) {
      setAccounts([...accounts, { ...acc, id: data.id }]);
    }
  };
  const addTransaction = async (tx: Omit<Transaction, 'id'>) => {
    if (!user) return;
    const { data, error } = await supabase.from('transactions').insert({
      user_id: user.id,
      amount: tx.amount,
      type: tx.type,
      category_id: tx.categoryId,
      sub_category_id: tx.subCategoryId,
      account_id: tx.accountId,
      date: tx.date,
      description: tx.description,
      is_recurring: tx.isRecurring,
      frequency: tx.frequency,
      receipt_image: tx.receiptImage
    }).select().single();
    if (data) {
      const newTx = { ...tx, id: data.id };
      const account = accounts.find(a => a.id === tx.accountId);
      if (account) {
        const change = tx.type === 'INCOME' ? tx.amount : -tx.amount;
        const newBalance = account.balance + change;
        await supabase.from('accounts').update({ balance: newBalance }).eq('id', account.id);
        setAccounts(accounts.map(a => a.id === account.id ? { ...a, balance: newBalance } : a));
      }
      setTransactions(prev => [newTx, ...prev].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
      setView('HOME');
      setTimeout(() => refreshCoachTip(), 1000);
    }
  };

  const updateTransaction = async (updatedTx: Transaction) => {
    const oldTx = transactions.find(t => t.id === updatedTx.id);
    if (!oldTx) return;
    const { error } = await supabase.from('transactions').update({
      amount: updatedTx.amount,
      description: updatedTx.description,
      type: updatedTx.type,
      category_id: updatedTx.categoryId,
      sub_category_id: updatedTx.subCategoryId,
      date: updatedTx.date
    }).eq('id', updatedTx.id);

    if (!error) {
      setTransactions(transactions.map(t => t.id === updatedTx.id ? updatedTx : t));

      // Recalculate balances
      const balanceChanges = new Map<string, number>();

      // Revert old transaction
      const oldChange = oldTx.type === 'INCOME' ? -oldTx.amount : oldTx.amount;
      balanceChanges.set(oldTx.accountId, (balanceChanges.get(oldTx.accountId) || 0) + oldChange);
      // Apply new transaction
      const newChange = updatedTx.type === 'INCOME' ? updatedTx.amount : -updatedTx.amount;
      balanceChanges.set(updatedTx.accountId, (balanceChanges.get(updatedTx.accountId) || 0) + newChange);

      // Update Supabase and local state for accounts
      const updatedAccounts = [...accounts];
      for (const [accId, change] of balanceChanges.entries()) {
        const acc = updatedAccounts.find(a => a.id === accId);
        if (acc && change !== 0) {
          const newBalance = acc.balance + change;
          await supabase.from('accounts').update({ balance: newBalance }).eq('id', accId);
          acc.balance = newBalance;
        }
      }
      setAccounts(updatedAccounts);
      setView('HOME');
      setToast("Transacción actualizada");
    }
  };
  const deleteTransaction = async (id: string) => {
    const txToDelete = transactions.find(t => t.id === id);
    if (!txToDelete) return;
    await supabase.from('transactions').delete().eq('id', id);

    const account = accounts.find(a => a.id === txToDelete.accountId);
    if (account) {
      const change = txToDelete.type === 'INCOME' ? -txToDelete.amount : txToDelete.amount;
      const newBalance = account.balance + change;
      await supabase.from('accounts').update({ balance: newBalance }).eq('id', account.id);
      setAccounts(accounts.map(a => a.id === account.id ? { ...a, balance: newBalance } : a));
    }
    setTransactions(transactions.filter(t => t.id !== id));
    setView('HOME');
  };
  const refreshCoachTip = async () => {
    setCoachTip("Consultando a tu coach...");
    const tip = await aiService.getCoachTip(transactions, totalBalance);
    setCoachTip(tip);
  };
  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      maximumFractionDigits: 0
    }).format(val);
  };
  return (
    <AppContext.Provider value={{
      view, setView, user, login, register, logout, updateUser, completeOnboarding,
      accounts, addAccount, transactions, addTransaction, updateTransaction, deleteTransaction,
      totalBalance, coachTip, refreshCoachTip, formatCurrency,
      editingTransaction, setEditingTransaction,
      toast, setToast
    }}>
      {children}
    </AppContext.Provider>
  );
};

const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within AppProvider');
  return context;
};

// --- Components ---

const Button: React.FC<{
  children: React.ReactNode;
  onClick?: () => void;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  className?: string;
  fullWidth?: boolean;
  disabled?: boolean;
  title?: string;
}> = ({ children, onClick, variant = 'primary', className = '', fullWidth = false, disabled = false, title }) => {
  const baseStyle = "py-3.5 px-6 rounded-2xl font-semibold transition-all active:scale-95 flex items-center justify-center gap-2";
  const variants = {
    primary: "bg-teal-500 text-white shadow-lg shadow-teal-500/30 hover:bg-teal-600 disabled:bg-teal-300 disabled:shadow-none disabled:cursor-not-allowed",
    secondary: "bg-orange-500 text-white shadow-lg shadow-orange-500/30 hover:bg-orange-600",
    outline: "border-2 border-slate-200 text-slate-600 hover:bg-slate-50 disabled:bg-slate-100 disabled:cursor-not-allowed",
    ghost: "text-teal-600 hover:bg-teal-50",
    danger: "bg-red-500 text-white shadow-lg shadow-red-500/30 hover:bg-red-600"
  };

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={`${baseStyle} ${variants[variant]} ${fullWidth ? 'w-full' : ''} ${className}`}
    >
      {children}
    </button>
  );
};

const Toast: React.FC = () => {
  const { toast, setToast } = useApp();
  if (!toast) return null;

  return (
    <div
      onClick={() => setToast(null)}
      className="fixed bottom-20 left-1/2 -translate-x-1/2 bg-slate-800 text-white text-sm font-medium py-3 px-6 rounded-full shadow-lg z-50 animate-fade-in cursor-pointer"
    >
      <i className="fa-solid fa-check-circle text-teal-400 mr-2"></i>
      {toast}
    </div>
  );
};


// 1. Auth Flow
const SplashView = () => {
  const { setView } = useApp();
  return (
    <div className="h-screen flex flex-col items-center justify-center p-6 bg-white text-center">
      <div className="w-20 h-20 bg-teal-100 rounded-3xl flex items-center justify-center mb-6 text-teal-600 text-4xl">
        <i className="fa-solid fa-coins"></i>
      </div>
      <h1 className="text-4xl font-bold text-slate-800 mb-2">MiPlataHoy</h1>
      <p className="text-slate-500 mb-12 text-lg">Toda tu plata en un solo número.</p>

      <div className="w-full space-y-4">
        <Button fullWidth onClick={() => setView('REGISTER')}>Crear cuenta</Button>
        <Button fullWidth variant="outline" onClick={() => setView('LOGIN')}>Iniciar sesión</Button>
        <div className="pt-4">
          <button className="text-slate-500 font-medium flex items-center justify-center gap-3 w-full p-4 rounded-xl border border-slate-200 hover:bg-slate-50 transition-colors">
            <i className="fa-brands fa-google text-lg"></i> Continuar con Google
          </button>
        </div>
      </div>
    </div>
  );
};

const LoginView = () => {
  const { login, setView } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  return (
    <div className="h-screen flex flex-col p-6 bg-white">
      <button onClick={() => setView('SPLASH')} className="w-10 h-10 flex items-center justify-center rounded-full bg-slate-100 mb-8">
        <i className="fa-solid fa-arrow-left text-slate-600"></i>
      </button>
      <h2 className="text-3xl font-bold text-slate-800 mb-2">Bienvenido de nuevo</h2>
      <p className="text-slate-500 mb-8">Ingresa tus datos para continuar.</p>

      <div className="space-y-4 flex-1">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Correo electrónico</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full p-4 bg-slate-50 rounded-xl border border-slate-200 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 outline-none transition-all"
            placeholder="tu@correo.com"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Contraseña</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full p-4 bg-slate-50 rounded-xl border border-slate-200 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 outline-none transition-all"
            placeholder="clave"
          />
        </div>
        <div className="text-right">
          <button className="text-teal-600 text-sm font-medium">¿Olvidaste tu contraseña?</button>
        </div>
      </div>

      <div className="pb-4">
        <Button fullWidth onClick={() => login(email, password)} disabled={!email || !password}>
          Iniciar sesión
        </Button>

        <div className="relative flex py-5 items-center">
          <div className="flex-grow border-t border-slate-200"></div>
          <span className="flex-shrink mx-4 text-slate-400 text-sm">o</span>
          <div className="flex-grow border-t border-slate-200"></div>
        </div>
        <button className="text-slate-500 font-medium flex items-center justify-center gap-3 w-full p-4 rounded-xl border border-slate-200 hover:bg-slate-50 transition-colors">
          <i className="fa-brands fa-google text-lg"></i> Continuar con Google
        </button>
        <p className="text-center mt-6 text-slate-500 text-sm">
          ¿No tienes cuenta? <button onClick={() => setView('REGISTER')} className="text-teal-600 font-semibold">Crea una</button>
        </p>
      </div>
    </div>
  );
};

const RegisterView = () => {
  const { register, setView } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [apiKey, setApiKey] = useState('');
  const [name, setName] = useState('');

  const getPasswordStrength = (pw: string) => {
    let strength = 0;
    if (pw.length >= 8) strength++;
    if (pw.match(/[a-z]/) && pw.match(/[A-Z]/)) strength++;
    if (pw.match(/[0-9]/)) strength++;
    if (pw.match(/[^a-zA-Z0-9]/)) strength++;
    return strength;
  };
  const strength = getPasswordStrength(password);

  const isFormValid = email && password.length >= 8 && password === confirmPassword && termsAccepted;

  return (
    <div className="min-h-screen flex flex-col p-6 bg-white">
      <button onClick={() => setView('SPLASH')} className="w-10 h-10 flex items-center justify-center rounded-full bg-slate-100 mb-8">
        <i className="fa-solid fa-arrow-left text-slate-600"></i>
      </button>
      <h2 className="text-3xl font-bold text-slate-800 mb-2">Crear cuenta</h2>
      <p className="text-slate-500 mb-8">Empieza a controlar tu dinero hoy.</p>

      <div className="space-y-4 flex-1 overflow-y-auto">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Correo electrónico</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full p-4 bg-slate-50 rounded-xl border border-slate-200 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 outline-none transition-all"
            placeholder="tu@correo.com"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Contraseña</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full p-4 bg-slate-50 rounded-xl border border-slate-200 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 outline-none transition-all"
            placeholder="Mínimo 8 caracteres"
          />
          <div className="mt-2 flex gap-1">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className={`h-1.5 flex-1 rounded-full transition-all ${i <= strength ? 'bg-teal-500' : 'bg-slate-200'}`}></div>
            ))}
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Confirmar Contraseña</label>
          <input
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="w-full p-4 bg-slate-50 rounded-xl border border-slate-200 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 outline-none transition-all"
            placeholder="Repite tu contraseña"
          />
          {password && confirmPassword && password !== confirmPassword && <p className="text-red-500 text-xs mt-1">Las contraseñas no coinciden.</p>}
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Gemini API Key <span className="text-slate-400">(Opcional)</span>
          </label>
          <input
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            className="w-full p-4 bg-slate-50 rounded-xl border border-slate-200 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 outline-none transition-all"
            placeholder="Ingresa tu clave de API de Gemini"
          />
          <p className="text-xs text-slate-400 mt-1">Si no agregas una clave, las funciones de IA no estarán disponibles.</p>
        </div>
        <div className="flex items-center space-x-2 pt-2">
          <input type="checkbox" id="terms" checked={termsAccepted} onChange={e => setTermsAccepted(e.target.checked)} className="h-4 w-4 rounded border-gray-300 text-teal-600 focus:ring-teal-500" />
          <label htmlFor="terms" className="text-sm text-slate-500">
            Acepto los <a href="#" className="text-teal-600 font-semibold underline">Términos y Condiciones</a>
          </label>
        </div>
      </div>

      <div className="pt-4 pb-4">
        <Button fullWidth onClick={() => register(email, password, name, apiKey)} disabled={!isFormValid}>
          Crear cuenta
        </Button>
        <div className="relative flex py-5 items-center">
          <div className="flex-grow border-t border-slate-200"></div>
          <span className="flex-shrink mx-4 text-slate-400 text-sm">o</span>
          <div className="flex-grow border-t border-slate-200"></div>
        </div>
        <button className="text-slate-500 font-medium flex items-center justify-center gap-3 w-full p-4 rounded-xl border border-slate-200 hover:bg-slate-50 transition-colors">
          <i className="fa-brands fa-google text-lg"></i> Continuar con Google
        </button>
        <p className="text-center mt-6 text-slate-500 text-sm">
          ¿Ya tienes cuenta? <button onClick={() => setView('LOGIN')} className="text-teal-600 font-semibold">Inicia sesión</button>
        </p>
      </div>
    </div>
  );
};

// 2. Onboarding Flow
const OnboardingView = () => {
  const { completeOnboarding } = useApp();
  const [step, setStep] = useState(0);

  const steps = [
    {
      icon: 'fa-sack-dollar',
      title: 'Tu saldo en un vistazo',
      desc: 'Olvídate de sumar mentalmente. Ve cuánto dinero tienes disponible sumando todas tus cuentas.'
    },
    {
      icon: 'fa-bolt',
      title: 'Registro ultra rápido',
      desc: 'Registra tus gastos e ingresos en menos de 5 segundos. Sin complicaciones.'
    },
    {
      icon: 'fa-robot',
      title: 'Tu Coach Financiero',
      desc: 'Recibe consejos personalizados con Inteligencia Artificial para mejorar tus hábitos.'
    }
  ];

  return (
    <div className="h-screen flex flex-col p-6 bg-white text-center">
      <div className="flex justify-end pt-4">
        <button onClick={completeOnboarding} className="text-slate-400 font-medium">Omitir</button>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center">
        <div className="w-64 h-64 bg-teal-50 rounded-full flex items-center justify-center mb-8 relative">
          <div className="absolute inset-0 rounded-full border-4 border-teal-100 animate-pulse"></div>
          <i className={`fa-solid ${steps[step].icon} text-6xl text-teal-500`}></i>
        </div>
        <h2 className="text-2xl font-bold text-slate-800 mb-4">{steps[step].title}</h2>
        <p className="text-slate-500 px-4 leading-relaxed">{steps[step].desc}</p>
      </div>

      <div className="pb-8">
        <div className="flex justify-center gap-2 mb-8">
          {steps.map((_, i) => (
            <div key={i} className={`h-2 rounded-full transition-all duration-300 ${i === step ? 'w-8 bg-teal-500' : 'w-2 bg-slate-200'}`}></div>
          ))}
        </div>
        <Button fullWidth onClick={() => {
          if (step < 2) setStep(step + 1);
          else completeOnboarding();
        }}>
          {step === 2 ? '¡Empezar!' : 'Siguiente'}
        </Button>
      </div>
    </div>
  );
};

// 3. Home Flow
const HomeView = () => {
  const { user, setView, totalBalance, transactions, formatCurrency, coachTip, setEditingTransaction } = useApp();
  const [showAccounts, setShowAccounts] = useState(false);
  const [isCoachTipVisible, setIsCoachTipVisible] = useState(true);

  // Greeting
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Buenos días' : hour < 18 ? 'Buenas tardes' : 'Buenas noches';

  const handleTransactionClick = (tx: Transaction) => {
    setEditingTransaction(tx);
    setView('TRANSACTION_DETAIL');
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      {/* Header */}
      <div className="bg-white p-6 pb-8 rounded-b-[2.5rem] shadow-sm relative z-10">
        <div className="flex justify-between items-center mb-6">
          <div>
            <p className="text-slate-400 text-sm font-medium">{greeting},</p>
            <h1 className="text-xl font-bold text-slate-800">{user?.name || 'Amigo'}</h1>
          </div>
          <button onClick={() => setView('SETTINGS')} className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center text-slate-600 hover:bg-slate-100">
            <i className="fa-solid fa-gear"></i>
          </button>
        </div>

        {/* Balance */}
        <div className="text-center mb-6 cursor-pointer" onClick={() => setShowAccounts(true)}>
          <p className="text-slate-400 text-sm font-medium mb-1 uppercase tracking-wide">Mi Plata Hoy</p>
          <h2 className={`text-[2.75rem] leading-none font-bold tracking-tight ${totalBalance < 0 ? 'text-red-500' : 'text-slate-800'}`}>
            {formatCurrency(totalBalance)}
          </h2>
          <div className="mt-2 inline-flex items-center gap-1 px-3 py-1 rounded-full bg-green-50 text-green-600 text-xs font-semibold">
            <i className="fa-solid fa-arrow-trend-up"></i> +2.4% vs mes anterior
          </div>
        </div>

        {/* Coach Card */}
        {isCoachTipVisible && (
          <div className="bg-gradient-to-r from-indigo-500 to-purple-600 rounded-2xl p-4 text-white relative overflow-hidden shadow-lg shadow-indigo-500/20">
            <button onClick={() => setIsCoachTipVisible(false)} className="absolute top-2 right-2 w-6 h-6 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center z-20 transition-colors">
              <i className="fa-solid fa-times text-white text-xs"></i>
            </button>
            <div className="relative z-10 flex gap-4 items-start">
              <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0">
                <i className="fa-solid fa-wand-magic-sparkles text-white text-lg"></i>
              </div>
              <div className="flex-1 pr-4">
                <h3 className="font-bold text-sm opacity-90 mb-1">Tip del Coach IA</h3>
                <p className="text-sm leading-relaxed font-medium opacity-95">
                  "{coachTip}"
                </p>
              </div>
            </div>
            {/* Decorative circles */}
            <div className="absolute -right-4 -top-4 w-24 h-24 bg-white/10 rounded-full blur-xl"></div>
            <div className="absolute -left-4 -bottom-4 w-20 h-20 bg-white/10 rounded-full blur-xl"></div>
          </div>
        )}
      </div>

      {/* Transactions List */}
      <div className="p-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-bold text-slate-800">Últimos movimientos</h3>
          <button className="text-teal-600 text-sm font-semibold">Ver todo</button>
        </div>

        <div className="space-y-3">
          {transactions.length === 0 ? (
            <div className="text-center py-10 opacity-50">
              <i className="fa-solid fa-receipt text-4xl mb-2 text-slate-300"></i>
              <p>No hay movimientos aún.</p>
            </div>
          ) : (
            transactions.slice(0, 10).map(tx => {
              const category = CATEGORIES.find(c => c.id === tx.categoryId) || CATEGORIES.find(c => c.id === 'other')!;
              const subCategory = category.subCategories?.find(sc => sc.id === tx.subCategoryId);
              const isExpense = tx.type === 'EXPENSE';
              return (
                <div key={tx.id} onClick={() => handleTransactionClick(tx)} className="bg-white p-4 rounded-2xl flex items-center gap-4 shadow-sm cursor-pointer hover:shadow-md transition-shadow">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-xl ${category.color}`}>
                    <i className={`fa-solid ${category.icon}`}></i>
                  </div>
                  <div className="flex-1">
                    <p className="font-bold text-slate-800 flex items-center gap-2">
                      {tx.description}
                      {tx.isRecurring && <i className="fa-solid fa-repeat text-teal-500 text-xs" title={`Recurrente ${tx.frequency}`}></i>}
                    </p>
                    <p className="text-xs text-slate-400">{subCategory ? `${category.name} / ${subCategory.name}` : category.name} • {new Date(tx.date).toLocaleDateString()}</p>
                  </div>
                  <div className={`font-bold ${isExpense ? 'text-slate-800' : 'text-green-600'}`}>
                    {isExpense ? '-' : '+'}{formatCurrency(tx.amount)}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Accounts Bottom Sheet Mock */}
      {showAccounts && (
        <div className="fixed inset-0 z-50 flex flex-col justify-end">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setShowAccounts(false)}></div>
          <div className="bg-white rounded-t-[2rem] p-6 relative z-10 animate-slide-up max-h-[80vh] overflow-y-auto">
            <div className="w-12 h-1.5 bg-slate-200 rounded-full mx-auto mb-6"></div>
            <h3 className="text-xl font-bold text-slate-800 mb-4">Mis Cuentas</h3>
            <div className="space-y-3 mb-6">
              {useApp().accounts.map(acc => {
                const typeInfo = ACCOUNT_TYPES[acc.type] || ACCOUNT_TYPES.OTHER;
                return (
                  <div key={acc.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${typeInfo.color}`}>
                        <i className={`fa-solid ${typeInfo.icon}`}></i>
                      </div>
                      <div>
                        <p className="font-bold text-slate-700">{acc.name}</p>
                        <p className="text-xs text-slate-400">{typeInfo.label}</p>
                      </div>
                    </div>
                    <p className="font-bold text-slate-800">{formatCurrency(acc.balance)}</p>
                  </div>
                )
              })}
            </div>
            <Button variant="outline" fullWidth onClick={() => { setShowAccounts(false); setView('SETTINGS'); }}>
              Administrar cuentas
            </Button>
          </div>
        </div>
      )}

      {/* FAB */}
      <button
        onClick={() => setView('ADD_TRANSACTION')}
        className="fixed bottom-6 right-6 w-16 h-16 bg-teal-500 text-white rounded-full shadow-lg shadow-teal-500/40 flex items-center justify-center text-2xl hover:scale-105 active:scale-95 transition-all z-40"
      >
        <i className="fa-solid fa-plus"></i>
      </button>
    </div>
  );
};

const fileToBase64 = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve((reader.result as string).split(',')[1]);
    reader.onerror = (error) => reject(error);
  });


// 4. Transaction Flow
const AddTransactionView = () => {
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
      // FIX: Explicitly define the type for finalCat to allow for optional subCategoryId.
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
    // Assuming file is jpeg for now, in real app would get from file object
    const result = await aiService.analyzeReceiptImage(receiptImage, 'image/jpeg');
    setIsProcessing(false);

    if (result) {
      setAmountStr(result.amount.toString());
      setDesc(result.description);
      setCategoryId(result.categoryId);
      setSubCategoryId(result.subCategoryId);
      setStep(2); // Go to details to confirm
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
            <span className="flex-shrink mx-4 text-slate-400 text-sm font-semibold">ó ingresa manually</span>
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
                  className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${isRecurring ? 'bg-teal-500' : 'bg-slate-200'
                    }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${isRecurring ? 'translate-x-5' : 'translate-x-0'
                      }`}
                  />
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
                      className={`py-3 rounded-xl text-sm font-semibold transition-all ${frequency === freq
                        ? 'bg-teal-500 text-white shadow'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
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


// 5. Transaction Detail/Edit View
const TransactionDetailView = () => {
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


// 6. Settings Manager
const SettingsView = () => {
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
      // Force a reload to clear state and show changes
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

// --- Main App Router ---

const Main = () => {
  const { view } = useApp();

  switch (view) {
    case 'SPLASH': return <SplashView />;
    case 'LOGIN': return <LoginView />;
    case 'REGISTER': return <RegisterView />;
    case 'ONBOARDING': return <OnboardingView />;
    case 'HOME': return <HomeView />;
    case 'ADD_TRANSACTION': return <AddTransactionView />;
    case 'SETTINGS': return <SettingsView />;
    case 'TRANSACTION_DETAIL': return <TransactionDetailView />;
    default: return <SplashView />;
  }
};

const App = () => (
  <AppProvider>
    <Main />
    <Toast />
  </AppProvider>
);

const root = createRoot(document.getElementById('root')!);
root.render(<App />);