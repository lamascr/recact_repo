import { InputHTMLAttributes, ReactNode } from 'react';
import { LucideIcon } from 'lucide-react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  icon?: LucideIcon;
  helperText?: string;
}

export function Input({ 
  label, 
  error, 
  icon: Icon, 
  helperText, 
  className = '', 
  ...props 
}: InputProps) {
  return (
    <div className="w-full">
      {label && (
        <label className="block text-sm font-medium text-neutral-900 mb-2">
          {label}
        </label>
      )}
      
      <div className="relative">
        {Icon && (
          <div className="absolute left-3 top-1/2 -translate-y-1/2">
            <Icon className="w-5 h-5 text-neutral-500" />
          </div>
        )}
        
        <input
          className={`
            w-full h-12 px-4 ${Icon ? 'pl-10' : ''} 
            rounded-base border border-neutral-200
            text-base font-regular text-neutral-900
            placeholder:text-neutral-500 placeholder:italic
            transition-all duration-fast
            focus:outline-none focus:border-primary-500 focus:ring-4 focus:ring-primary-50
            disabled:bg-neutral-100 disabled:text-neutral-500 disabled:cursor-not-allowed
            ${error ? 'border-error-500 ring-4 ring-error-50' : ''}
            ${className}
          `}
          {...props}
        />
      </div>

      {error && (
        <p className="mt-2 text-sm text-error-700">{error}</p>
      )}
      
      {helperText && !error && (
        <p className="mt-2 text-xs text-neutral-500">{helperText}</p>
      )}
    </div>
  );
}
