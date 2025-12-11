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

    const renderView = () => {
        switch (view) {
            case 'SPLASH':
                return <SplashView onNavigateToRegister={() => setView('REGISTER')} onNavigateToLogin={() => setView('LOGIN')} />;
            case 'LOGIN':
                return <LoginView onLogin={login} onNavigateToSplash={() => setView('SPLASH')} onNavigateToRegister={() => setView('REGISTER')} />;
            case 'REGISTER':
                return <RegisterView onRegister={register} onNavigateToSplash={() => setView('SPLASH')} onNavigateToLogin={() => setView('LOGIN')} />;
            case 'ONBOARDING':
                return <OnboardingView onComplete={completeOnboarding} />;
            case 'HOME':
                return <HomeView />;
            case 'ADD_TRANSACTION':
                return <AddTransactionView />;
            case 'SETTINGS':
                return <SettingsView />;
            case 'TRANSACTION_DETAIL':
                return <TransactionDetailView />;
            default:
                return <SplashView onNavigateToRegister={() => setView('REGISTER')} onNavigateToLogin={() => setView('LOGIN')} />;
        }
    };

    return (
        <>
            {renderView()}
            <Toast message={toast} onClose={() => setToast(null)} />
        </>
    );
};

const App: React.FC = () => {
    return (
        <AppProvider>
            <Main />
        </AppProvider>
    );
};

export default App;
