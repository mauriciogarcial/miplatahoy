import React from 'react';

export const Toast: React.FC<{ message: string }> = ({ message }) => (
  <div className="fixed top-6 left-1/2 transform -translate-x-1/2 bg-slate-800 text-white px-6 py-3 rounded-full shadow-xl flex items-center gap-3 animate-fade-in z-50 whitespace-nowrap">
    <i className="fa-solid fa-circle-info text-teal-400"></i>
    <span className="font-medium text-sm">{message}</span>
  </div>
);