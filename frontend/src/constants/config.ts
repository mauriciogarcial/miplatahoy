import { Category, AccountTypeInfo } from '../types/transaction.types';

// Transaction categories
export const CATEGORIES: Category[] = [
    { id: 'food', name: 'Alimentación', icon: 'fa-utensils', color: 'bg-orange-100 text-orange-600', subCategories: [{ id: 'groceries', name: 'Mercado' }, { id: 'restaurants', name: 'Restaurante' }] },
    { id: 'transport', name: 'Transporte', icon: 'fa-bus', color: 'bg-blue-100 text-blue-600', subCategories: [{ id: 'public', name: 'Público' }, { id: 'taxi', name: 'Taxi/App' }] },
    { id: 'housing', name: 'Vivienda', icon: 'fa-house', color: 'bg-indigo-100 text-indigo-600', subCategories: [{ id: 'rent', name: 'Arriendo' }, { id: 'services', name: 'Servicios' }] },
    { id: 'leisure', name: 'Ocio', icon: 'fa-gamepad', color: 'bg-purple-100 text-purple-600', subCategories: [{ id: 'entertainment', name: 'Cine/Shows' }, { id: 'hobbies', name: 'Hobbies' }] },
    { id: 'health', name: 'Salud', icon: 'fa-heart-pulse', color: 'bg-red-100 text-red-600' },
    { id: 'shopping', name: 'Compras', icon: 'fa-bag-shopping', color: 'bg-pink-100 text-pink-600' },
    { id: 'income', name: 'Ingreso', icon: 'fa-money-bill-wave', color: 'bg-green-100 text-green-600' },
    { id: 'other', name: 'Otros', icon: 'fa-shapes', color: 'bg-gray-100 text-gray-600' },
];

// Account type configurations
export const ACCOUNT_TYPES: Record<string, AccountTypeInfo> = {
    CASH: { icon: 'fa-wallet', label: 'Efectivo', color: 'text-green-600 bg-green-50' },
    BANK: { icon: 'fa-building-columns', label: 'Banco', color: 'text-blue-600 bg-blue-50' },
    NEQUI: { icon: 'fa-mobile-screen', label: 'Nequi', color: 'text-purple-600 bg-purple-50' },
    DAVIPLATA: { icon: 'fa-mobile-screen', label: 'Daviplata', color: 'text-red-600 bg-red-50' },
    OTHER: { icon: 'fa-piggy-bank', label: 'Otro', color: 'text-gray-600 bg-gray-50' },
};