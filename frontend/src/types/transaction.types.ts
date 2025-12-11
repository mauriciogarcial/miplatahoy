// Transaction and Account related types

export interface Account {
    id: string;
    name: string;
    type: 'CASH' | 'BANK' | 'NEQUI' | 'DAVIPLATA' | 'OTHER';
    balance: number;
}

export interface Transaction {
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

export interface SubCategory {
    id: string;
    name: string;
}

export interface Category {
    id: string;
    name: string;
    icon: string;
    color: string;
    subCategories?: SubCategory[];
}

export interface AccountTypeInfo {
    icon: string;
    label: string;
    color: string;
}
