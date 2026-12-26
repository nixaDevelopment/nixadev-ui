# @nixadevelopment/ui

React UI-компоненты от Nixa Development. Собраны на React 18/19, TypeScript и Tailwind CSS v4.

## Установка

Пакет публикуется в GitHub Packages. Настройте `.npmrc` в вашем проекте:

```
@nixadevelopment:registry=https://npm.pkg.github.com
```

Затем установите пакет:

```bash
npm install @nixadevelopment/ui
```

## Использование

Импортируйте компоненты и подключите стили один раз в точке входа приложения:

```tsx
import { Button } from '@nixadevelopment/ui';
import '@nixadevelopment/ui/styles.css';

export function App() {
  return (
    <>
      <Button>Primary</Button>
      <Button variant="ghost">Ghost</Button>
    </>
  );
}
```

## API

### `Button`

Расширяет нативный `React.ButtonHTMLAttributes<HTMLButtonElement>`.

| Prop      | Тип                    | По умолчанию | Описание           |
| --------- | ---------------------- | ------------ | ------------------ |
| `variant` | `'primary' \| 'ghost'` | `'primary'`  | Визуальный вариант |

## Токены темы

Стили определяют CSS-переменные с префиксом `nx`, которые можно переопределить в своём проекте:

```css
:root {
  --nx-bg: #111113;
  --nx-fg: #f4f4f6;
  --nx-accent: #6366f1;
  --nx-radius: 10px;
}
```

## Разработка

```bash
npm install       # установка зависимостей
npm run dev       # запуск демо-стенда (Vite)
npm run build:lib # сборка библиотеки в dist/
npm run lint      # линтинг через oxlint
```

## Лицензия

GPL-3.0
