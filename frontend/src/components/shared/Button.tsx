import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  fullWidth?: boolean;
}

export const Button: React.FC<ButtonProps> = ({ 
  children, 
  variant = 'primary', 
  fullWidth = false, 
  className = '', 
  ...props 
}) => {
  const baseStyles = "px-6 py-4 rounded-xl font-bold transition-all duration-200 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed text-sm";
  
  const variants = {
    primary: "bg-teal-500 text-white shadow-lg shadow-teal-500/30 hover:bg-teal-600 hover:shadow-teal-500/40",
    secondary: "bg-teal-50 text-teal-700 hover:bg-teal-100",
    outline: "border-2 border-slate-200 text-slate-600 hover:border-teal-500 hover:text-teal-600",
    ghost: "text-slate-500 hover:bg-slate-50 hover:text-slate-700",
    danger: "bg-red-50 text-red-600 hover:bg-red-100"
  };

  return (
    <button 
      className={`${baseStyles} ${variants[variant]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};