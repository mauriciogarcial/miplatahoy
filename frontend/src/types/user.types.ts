// User-related types
export type ViewState = 'SPLASH' | 'LOGIN' | 'REGISTER' | 'ONBOARDING' | 'HOME' | 'ADD_TRANSACTION' | 'SETTINGS' | 'TRANSACTION_DETAIL';

export interface User {
    id: string;
    email: string;
    name: string;
    onboardingComplete: boolean;
    apiKey?: string;
}
