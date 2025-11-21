import { ReactNode, ButtonHTMLAttributes, HTMLAttributes } from 'react';
import { Loader2 } from 'lucide-react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary';
  loading?: boolean;
  icon?: ReactNode;
  children: ReactNode;
  as?: 'button' | 'span';
}

export function Button({ 
  variant = 'primary', 
  loading = false, 
  icon, 
  children, 
  className = '',
  disabled,
  as = 'button',
  ...props 
}: ButtonProps) {
  const baseStyles = `
    flex items-center justify-center gap-2 
    h-12 px-6 rounded-base 
    font-semibold text-base
    transition-all duration-fast ease-out
    disabled:cursor-not-allowed
    cursor-pointer
  `;

  const variantStyles = {
    primary: `
      bg-primary-500 text-white
      hover:bg-primary-600 hover:-translate-y-0.5 hover:scale-105
      active:scale-98
      disabled:bg-neutral-200 disabled:text-neutral-500 disabled:transform-none
    `,
    secondary: `
      bg-transparent text-neutral-700 border-2 border-neutral-200
      hover:bg-neutral-50 hover:border-neutral-300
      active:bg-neutral-100
      disabled:border-neutral-200 disabled:text-neutral-500
    `,
  };

  const Component = as;

  const content = (
    <>
      {loading ? (
        <Loader2 className="w-5 h-5 animate-spin" />
      ) : icon}
      {children}
    </>
  );

  if (as === 'span') {
    return (
      <span
        className={`${baseStyles} ${variantStyles[variant]} ${className}`}
        {...(props as HTMLAttributes<HTMLSpanElement>)}
      >
        {content}
      </span>
    );
  }

  return (
    <button
      className={`${baseStyles} ${variantStyles[variant]} ${className}`}
      disabled={disabled || loading}
      {...props}
    >
      {content}
    </button>
  );
}
