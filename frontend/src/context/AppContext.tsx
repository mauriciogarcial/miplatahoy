import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../supabase';
import { aiService } from '../services/geminiService';
import { User, ViewState } from '../types/user.types';
import { Account, Transaction } from '../types/transaction.types';
import { formatCurrency } from '../utils/formatters';

// App Context Type
interface AppContextType {
  view: ViewState;
  setView: (v: ViewState) => void;
  user: User | null;
  login: (email: string, password?: string) => Promise<void>;
  register: (email: string, password: string, name: string, apiKey?: string) => Promise<void>;
  logout: () => void;
  updateUser: (data: Partial<User>) => void;
  completeOnboarding: () => void;
  accounts: Account[];
  addAccount: (acc: Omit<Account, 'id'>) => Promise<void>;
  transactions: Transaction[];
  addTransaction: (tx: Omit<Transaction, 'id'>) => Promise<void>;
  updateTransaction: (tx: Transaction) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;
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

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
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
        console.warn('Email ya existe');
        setToast('Este email ya está registrado. Intenta iniciar sesión.');
        setView('LOGIN');
        return;
      }

      console.log('Insertando perfil en tabla profiles...');
      const { error: profileError } = await supabase.from('profiles').insert({
        id: data.user.id, // Use same ID as Auth
        email,
        name,
        onboarding_complete: false,
        api_key: apiKey || null
      });

      if (profileError) {
        console.error('Error al insertar perfil:', profileError);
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

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within AppProvider');
  return context;
};