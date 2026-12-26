/**
 * @file context.ts
 * @description Контекст системы уведомлений и публичный хук `useToast()`.
 */
import { createContext, useContext } from 'react';
import type { ToastContextValue } from './types';

export const ToastContext = createContext<ToastContextValue | null>(null);

/**
 * Доступ к системе уведомлений. Возвращает `{ toast, dismiss }`.
 *
 * ```tsx
 * const { toast } = useToast();
 * toast('Сохранено');
 * toast.success({ title: 'Готово', description: 'Файл загружен' });
 * ```
 */
export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within <NixaProvider>.');
  }
  return context;
}
