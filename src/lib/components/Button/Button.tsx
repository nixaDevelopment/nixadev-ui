import React from 'react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'ghost';
}

export const Button: React.FC<ButtonProps> = ({ variant = 'primary', style, ...props }) => (
  <button
    style={{
      padding: '10px 18px',
      borderRadius: 'var(--nx-radius)',
      background: variant === 'primary' ? 'var(--nx-accent)' : 'transparent',
      color: 'var(--nx-fg)',
      border: variant === 'ghost' ? '1px solid var(--nx-fg)' : 'none',
      cursor: 'pointer',
      ...style,
    }}
    {...props}
  />
);
