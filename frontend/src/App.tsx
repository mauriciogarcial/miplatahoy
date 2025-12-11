import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Toast } from './components/shared/Toast';
import { SplashView } from './components/Auth/SplashView';
import { LoginView } from './components/Auth/LoginView';
import { RegisterView } from './components/Auth/RegisterView';
import { OnboardingView } from './components/Auth/OnboardingView';
import { HomeView } from './components/Dashboard/HomeView';
import { AddTransactionView } from './components/Transactions/AddTransactionView';
import { TransactionDetailView } from './components/Transactions/TransactionDetailView';
import { SettingsView } from './components/Settings/SettingsView';

const Main = () => {
  const { view, setView, login, register, completeOnboarding, toast, setToast } = useApp();

  return (
    <div className="font-sans text-slate-900 bg-slate-50 min-h-screen max-w-md mx-auto relative shadow-2xl overflow-hidden">
      {toast && <Toast message={toast} />}
      
      {view === 'SPLASH' && <SplashView />}
      {view === 'LOGIN' && <LoginView />}
      {view === 'REGISTER' && <RegisterView />}
      {view === 'ONBOARDING' && <OnboardingView />}
      {view === 'HOME' && <HomeView />}
      {view === 'ADD_TRANSACTION' && <AddTransactionView />}
      {view === 'TRANSACTION_DETAIL' && <TransactionDetailView />}
      {view === 'SETTINGS' && <SettingsView />}
    </div>
  );
};

export const App = () => {
  return (
    <AppProvider>
      <Main />
    </AppProvider>
  );
};