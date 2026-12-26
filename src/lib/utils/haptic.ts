/**
 * @file haptic.ts
 * @description Безопасные обёртки над тактильным откликом Telegram WebApp.
 * Не требуют внешних зависимостей и молча ничего не делают, если приложение
 * запущено вне Telegram (обычный браузер, SSR и т.п.).
 */

/** Тип уведомительного отклика, поддерживаемый Telegram. */
export type HapticNotification = 'error' | 'success' | 'warning';

interface TelegramHapticFeedback {
  notificationOccurred?: (type: HapticNotification) => void;
  selectionChanged?: () => void;
}

/** Достаёт объект HapticFeedback из глобального Telegram.WebApp, если он есть. */
const getHapticFeedback = (): TelegramHapticFeedback | undefined => {
  if (typeof window === 'undefined') return undefined;
  return (
    window as unknown as {
      Telegram?: { WebApp?: { HapticFeedback?: TelegramHapticFeedback } };
    }
  ).Telegram?.WebApp?.HapticFeedback;
};

/** Уведомительный отклик: используется для success/error/info-уведомлений. */
export const fireNotificationHaptic = (type: HapticNotification): void => {
  getHapticFeedback()?.notificationOccurred?.(type);
};

/** Отклик выбора: используется для нейтральных действий (табы, default-тост). */
export const fireSelectionHaptic = (): void => {
  getHapticFeedback()?.selectionChanged?.();
};
