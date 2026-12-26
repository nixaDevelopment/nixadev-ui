# @nixadevelopment/ui

React UI-компоненты от Nixa Development: гибкие, доступные и «живые» за счёт пружинной физики.
Собраны на React 18/19, TypeScript и Tailwind CSS v4 (только на этапе сборки).

## Возможности

- **Никаких лишних зависимостей (`"dependencies": {}`).** Утилиты, иконки, порталы и позиционирование реализованы внутри репозитория. Пакет не тянет сторонних модулей и использует только базовые `peerDependencies` приложения (`react`, `react-dom`, `framer-motion`).
- **Изолированные стили.** Каждый компонент стилизован в собственном CSS внутри
  `@layer components`, поэтому утилиты Tailwind с префиксом `nx:` и ваши классы
  перекрывают базовый вид **без `!important`** и без глобальных сбросов.
- **Единая система пропорциональных скруглений.** Геометрия (радиусы, капсулы, круги)
  выводится из одного коэффициента `--nx-radius-k`: от острых углов до полных капсул.
- **Адаптивная палитра.** Базовая тема и производные поверхности (`elevated`, `hover`,
  приглушённый текст) считаются динамически через `color-mix()`, поэтому смена темы
  одной точкой (`NixaProvider.theme`) корректно перекрашивает всё приложение, включая порталы.
- **Пружинные микро-анимации.** Плавающие подписи, живые свитчи, выезжающие шторки и тосты —
  всё на единой физике и с уважением к `prefers-reduced-motion`.

## Установка

Пакет публикуется в GitHub Packages. Настройте `.npmrc` в вашем проекте:

```
@nixadevelopment:registry=https://npm.pkg.github.com
```

Затем установите пакет:

```bash
npm install @nixadevelopment/ui
```

`react`, `react-dom` и `framer-motion` объявлены как `peerDependencies`. В современном
`npm` v7+ они ставятся автоматически вместе с пакетом, поэтому отдельная команда нужна,
только если этих библиотек ещё нет в вашем проекте:

```bash
npm install react react-dom framer-motion
```

## Подключение

Импортируйте стили один раз в точке входа приложения и оберните корень в `<NixaProvider>`:

```tsx
// main.tsx
import { createRoot } from 'react-dom/client';
import { NixaProvider } from '@nixadevelopment/ui';
import '@nixadevelopment/ui/styles.css';
import { App } from './App';

createRoot(document.getElementById('root')!).render(
  <NixaProvider haptic theme={{ radius: 0.28, accent: '#a864eb' }}>
    <App />
  </NixaProvider>,
);
```

- `@nixadevelopment/ui/styles.css` — собранные стили (тайлвиндовые утилиты `nx:*` + базовые
  слои компонентов). Эквивалент исходного `tokens.css`, если вы собираете CSS сами.
- `<NixaProvider>` обязателен: он подключает `LazyMotion`, публикует конфиг и поднимает
  систему уведомлений (`Toast`). Компоненты, использующие анимации, должны рендериться внутри него.

### Экспорты пакета

| Импорт                              | Что это                                        |
| ----------------------------------- | ---------------------------------------------- |
| `@nixadevelopment/ui`               | Все компоненты, хуки и публичные типы          |
| `@nixadevelopment/ui/styles.css`    | Готовые стили (Tailwind CLI + слои компонентов) |
| `@nixadevelopment/ui/package.json`  | Манифест пакета                                |

## Настройка темы

Вся тема задаётся единой точкой — пропом `theme` у `<NixaProvider>`. Значения пробрасываются
в CSS-переменные `--nx-*` на `document.documentElement`, поэтому геометрия и палитра
синхронно обновляются во всём приложении, включая порталы (`Select`, `Drawer`, `Toast`).

### Поля `theme` (`NixaTheme`)

| Поле          | Тип                          | По умолчанию          | CSS-переменная     | Описание                                                       |
| ------------- | ---------------------------- | --------------------- | ------------------ | -------------------------------------------------------------- |
| `radius`      | `number`                     | `0.28`                | `--nx-radius-k`    | Коэффициент скругления от `0` до `1`. См. шкалу ниже.          |
| `accent`      | `string`                     | `#a864eb`             | `--nx-accent`      | Основной акцент бренда.                                        |
| `accentFg`    | `string`                     | `#ffffff`             | `--nx-accent-fg`   | Контрастный текст/иконки поверх акцентной заливки.             |
| `bg`          | `string`                     | `#0c0a12`             | `--nx-bg`          | Цвет фона приложения.                                          |
| `surface`     | `string`                     | `#15121f`             | `--nx-surface`     | Цвет поверхностей (карточки, меню, панели).                    |
| `border`      | `string`                     | `rgba(168,100,235,.16)` | `--nx-border`    | Цвет границ.                                                   |
| `fg`          | `string`                     | `#f6f4fa`             | `--nx-fg`          | Основной цвет текста.                                          |
| `colorScheme` | `'light' \| 'dark'`          | авто по `bg`          | `color-scheme`     | Полярность нативного UI (менеджер паролей, скроллбары).        |

> `colorScheme` по умолчанию вычисляется по относительной яркости `bg`: светлый фон → `'light'`,
> тёмный → `'dark'`; без `bg` берётся дефолтная тёмная палитра Nixa.

### Шкала `radius`

Значение `radius` — это единый коэффициент, от которого считаются все радиусы кита:

| Значение    | Вид                                                             |
| ----------- | --------------------------------------------------------------- |
| `0`         | Полностью острые углы.                                          |
| `0.28`      | Мягкие скругления (значение по умолчанию).                      |
| `0.5` и выше| Полные капсулы и круги (радиус доходит до половины высоты).     |
| `1`         | Максимально «капсульный» вид для всех элементов.                |

Для элементов с собственной высотой/размером радиус считается как
`calc(размер * var(--nx-radius-k))`, поэтому при `k >= 0.5` формула автоматически даёт капсулу.

### Флаги

| Проп            | Тип                              | По умолчанию | Описание                                                                 |
| --------------- | -------------------------------- | ------------ | ------------------------------------------------------------------------ |
| `haptic`        | `boolean`                        | `false`      | Глобальный тактильный отклик Telegram. По умолчанию выключен.            |
| `reducedMotion` | `'user' \| 'always' \| 'never'`  | `'user'`     | Режим сниженной анимации (`MotionConfig`).                               |
| `transition`    | `Transition`                     | упругая пружина | Переход по умолчанию для всех анимаций.                              |
| `toastPosition` | `'top-center' \| 'top-right' \| 'bottom-center' \| 'bottom-right'` | `'top-center'` | Позиция вьюпорта уведомлений. |
| `toastClassNames` | `ToastClassNames`              | —            | Кастомизация классов уведомлений.                                        |

Любой компонент принимает локальный проп `haptic`, который переопределяет глобальный флаг;
по умолчанию скрытых платформенных вызовов не происходит.

### CSS-токены

Переменные доступны и внутри кита, и во внешних компонентах проекта. Производные значения
(`elevated`, `hover`, `fg-muted`, `fg-subtle`, `shadow-glow`) считаются динамически через
`color-mix()` от базовых токенов — их не нужно переопределять вручную.

| Токен                                     | Назначение                                              |
| ----------------------------------------- | ------------------------------------------------------- |
| `--nx-radius-k`                           | Базовый коэффициент скругления.                         |
| `--nx-r-sm` / `--nx-r-md` / `--nx-r-lg`   | Готовые радиусы: бейджи/кнопки/карточки.                |
| `--nx-bg`                                 | Фон приложения.                                         |
| `--nx-surface`                            | Базовая поверхность.                                    |
| `--nx-surface-elevated` / `--nx-surface-hover` | Производные поверхности (поднятая / наведение).   |
| `--nx-border` / `--nx-border-subtle` / `--nx-border-strong` | Границы разной контрастности.       |
| `--nx-fg` / `--nx-fg-muted` / `--nx-fg-subtle` | Текст: основной / приглушённый / слабый.          |
| `--nx-accent` / `--nx-accent-fg`          | Основной акцент и текст поверх него.                    |
| `--nx-accent-hover` / `--nx-accent-deep` / `--nx-accent-soft` | Производные акцента.                |
| `--nx-gradient` / `--nx-gradient-cool` / `--nx-gradient-warm` | Фирменные градиенты.               |
| `--nx-pink` / `--nx-cyan` / `--nx-mint` / `--nx-amber` / `--nx-coral` / `--nx-indigo` | Доп. акценты (+ `-soft`-варианты). |
| `--nx-shadow-glow` / `--nx-shadow-card`   | Тени: свечение акцентом / карточная.                    |
| `--nx-transition`                         | Базовый тайминг переходов.                              |

Пример использования в своём компоненте:

```css
.my-card {
  background: var(--nx-surface-elevated);
  color: var(--nx-fg);
  border: 1px solid var(--nx-border);
  border-radius: var(--nx-r-lg);
}
```

---

## Компоненты

Все интерактивные компоненты прокидывают `ref` на корневой DOM-элемент, задают `displayName`,
пробрасывают нативные HTML-атрибуты и поддерживают `className` (шорткат к корню) и
`classNames` (карта классов для слотов). Состояния выражены в `data-*` атрибутах.

### `CapsuleTabs`

Универсальные табы в виде капсул с анимированной активной пилюлей. Поддерживают иконки,
разделители и горизонтальный скролл с динамическим «туманом» по краям и авто-центрированием
активного таба.

```tsx
import { useState } from 'react';
import { CapsuleTabs } from '@nixadevelopment/ui';

const items = [
  { id: 'home', label: 'Главная', icon: HomeIcon },
  { id: 'search', label: 'Поиск', icon: SearchIcon },
  { id: 'profile', label: 'Профиль', icon: UserIcon },
];

export function Nav() {
  const [active, setActive] = useState('home');

  return (
    <CapsuleTabs
      items={items}
      activeId={active}
      onChange={(id) => setActive(id)}
      scrollable
    />
  );
}
```

| Проп         | Тип                                            | По умолчанию | Описание                                        |
| ------------ | ---------------------------------------------- | ------------ | ----------------------------------------------- |
| `items`      | `CapsuleTabItem[]`                             | —            | Список табов.                                   |
| `activeId`   | `string`                                       | —            | Идентификатор активного таба.                   |
| `onChange`   | `(id: string, item: CapsuleTabItem) => void`   | —            | Колбэк выбора таба.                             |
| `scrollable` | `boolean`                                      | `false`      | Горизонтальный скролл с туманом и центрированием. |
| `dividers`   | `boolean`                                      | `false`      | Разделители между неактивными соседями.         |
| `iconSize`   | `number \| string`                             | `18`         | Размер, передаваемый в иконку.                  |
| `haptic`     | `boolean`                                      | из конфига   | Тактильный отклик при выборе.                   |
| `classNames` | `CapsuleTabsClassNames`                        | —            | Слоты: `wrapper, scroller, list, item, indicator, divider`. |
| `className`  | `string`                                       | —            | Шорткат к `classNames.wrapper`.                 |
| `aria-label` | `string`                                       | —            | Подпись `tablist`.                              |

`CapsuleTabItem`: `{ id: string; label?: ReactNode; icon?: ComponentType<{ size?; className?; style? }>; disabled?: boolean }`.

### `Toast` (`ToastProvider` + `useToast`)

Система уведомлений уже поднимается внутри `<NixaProvider>`, поэтому в приложении достаточно
 использовать хук `useToast()`. Отдельный `ToastProvider` нужен, только если вы собираете
конфигурацию вручную.

```tsx
import { useToast, FillButton } from '@nixadevelopment/ui';

export function SaveButton() {
  const { toast, dismiss } = useToast();

  return (
    <>
      <FillButton onClick={() => toast.success({ title: 'Сохранено' })}>
        Сохранить
      </FillButton>

      <FillButton onClick={() => toast('Просто текст')}>Напомнить</FillButton>
      <FillButton onClick={() => toast.error('Не удалось загрузить')}>Ошибка</FillButton>
      <FillButton onClick={() => dismiss()}>Очистить все</FillButton>
    </>
  );
}
```

`useToast()` возвращает `{ toast, dismiss }`:

| Член      | Тип                                                       | Описание                                     |
| --------- | --------------------------------------------------------- | -------------------------------------------- |
| `toast`   | `(input, options?) => string`                             | Показать уведомление. Возвращает `id`.       |
| `toast.success` / `.error` / `.info` | `(input, options?) => string`          | Шорткаты вариантов.                           |
| `dismiss` | `(id?: string) => void`                                   | Закрыть одно (`id`) или все (без аргумента). |

`ToastOptions`:

| Поле          | Тип                                            | По умолчанию | Описание                                  |
| ------------- | ---------------------------------------------- | ------------ | ----------------------------------------- |
| `title`       | `ReactNode`                                    | —            | Заголовок (основной текст).               |
| `description` | `ReactNode`                                    | —            | Описание под заголовком.                  |
| `variant`     | `'default' \| 'success' \| 'error' \| 'info'`  | `'default'`  | Визуальный вариант (`data-variant`).      |
| `duration`    | `number`                                       | `4000`       | Время авто-скрытия, мс. `<= 0` / `Infinity` — не закрывать. |

Позиция вьюпорта задаётся на провайдере (`NixaProvider.toastPosition` или `ToastProvider.position`).

### `FillButton`

Кнопка с радиальной заливкой из центра на чистом CSS. Поддерживает размеры, шорткат перекраски
`color` и гибкую настройку внешнего свечения `glow`.

```tsx
import { FillButton } from '@nixadevelopment/ui';

<FillButton>Основное действие</FillButton>

<FillButton size="lg" color="var(--nx-cyan)">Циановая</FillButton>

<FillButton glow={false}>Без свечения</FillButton>

<FillButton glow={{ blur: 24, opacity: 0.5, color: '#f4a7d6' }}>
  Мягкое свечение
</FillButton>

<FillButton glow="0 0 16px #ff0">Кастомная тень</FillButton>
```

| Проп      | Тип                                        | По умолчанию | Описание                                                     |
| --------- | ------------------------------------------ | ------------ | ------------------------------------------------------------ |
| `size`    | `'sm' \| 'md' \| 'lg'`                     | `'md'`       | Размер кнопки.                                              |
| `color`   | `string`                                   | —            | Шорткат перекраски (задаёт `--nx-fill-btn-accent`).          |
| `glow`    | `boolean \| string \| FillButtonGlow`      | `true`       | Свечение: `false` выключает, строка — готовый `box-shadow`, объект — тонкая настройка. |
| `haptic`  | `boolean`                                  | из конфига   | Тактильный отклик при клике.                                 |
| `...props`| `ButtonHTMLAttributes<HTMLButtonElement>`  | —            | Нативные атрибуты `<button>`.                               |

`FillButtonGlow`:

| Поле      | Тип      | По умолчанию                              | Описание            |
| --------- | -------- | ----------------------------------------- | ------------------- |
| `blur`    | `number` | `14`                                      | Радиус размытия, px.|
| `spread`  | `number` | `0`                                       | Расширение тени, px.|
| `opacity` | `number` | `0.28`                                    | Прозрачность `0..1`.|
| `offsetX` | `number` | `0`                                       | Смещение по X, px.  |
| `offsetY` | `number` | `0`                                       | Смещение по Y, px.  |
| `color`   | `string` | из `color` или `var(--nx-accent)`         | Цвет тени.          |

### `Switch`

Переключатель с «живой» физикой: при зажатии бегунок растягивается, перемещение идёт упругой
пружиной. Поддерживает управляемый и неуправляемый режимы, подписи, иконки и скрытый
`<input type="checkbox">` для HTML-форм.

```tsx
import { useState } from 'react';
import { Switch } from '@nixadevelopment/ui';

export function Settings() {
  const [on, setOn] = useState(true);

  return (
    <>
      <Switch
        checked={on}
        onCheckedChange={setOn}
        label="Уведомления"
        description="Push-уведомления в браузере"
      />

      <Switch
        defaultChecked
        name="newsletter"
        label="Подписка на новости"
        checkedIcon={<CheckIcon />}
        uncheckedIcon={<XIcon />}
      />
    </>
  );
}
```

| Проп               | Тип                                  | По умолчанию | Описание                                          |
| ------------------ | ------------------------------------ | ------------ | ------------------------------------------------- |
| `size`             | `'sm' \| 'md' \| 'lg'`               | `'md'`       | Размер переключателя.                             |
| `checked`          | `boolean`                            | —            | Управляемое состояние.                            |
| `defaultChecked`   | `boolean`                            | `false`      | Начальное состояние в неуправляемом режиме.       |
| `onCheckedChange`  | `(checked: boolean) => void`         | —            | Колбэк смены состояния.                           |
| `name` / `value`   | `string` / `string`                  | —            | Скрытый `<input type="checkbox">` для форм.       |
| `label`            | `ReactNode`                          | —            | Подпись (клик по ней тоже переключает).           |
| `description`      | `ReactNode`                          | —            | Описание под подписью.                            |
| `labelPosition`    | `'left' \| 'right'`                  | `'right'`    | Положение подписи.                                |
| `color`            | `string`                             | —            | Шорткат перекраски (`--nx-switch-accent`).        |
| `checkedIcon` / `uncheckedIcon` | `ReactNode`              | —            | Иконка в бегунке для каждого состояния.           |
| `haptic`           | `boolean`                            | из конфига   | Тактильный отклик при переключении.               |
| `classNames`       | `SwitchClassNames`                   | —            | Слоты: `root, track, thumb, label, description`.  |
| `...props`         | `ButtonHTMLAttributes<HTMLButtonElement>` | —       | Нативные атрибуты.                                |

### `Input`

Текстовое поле с плавающей подписью, слотами, встроенными контролами и микро-анимациями
(встряхивание при ошибке, плавный выезд подсказки).

```tsx
import { Input } from '@nixadevelopment/ui';

<Input label="E-mail" placeholder="you@example.com" />

{/* Для type="password" кнопка-глазок включается автоматически */}
<Input label="Пароль" type="password" />

<Input
  label="Поиск"
  floatingLabel
  clearable
  leftSection={<SearchIcon size={16} />}
  description="Регистр не важен"
/>

<Input label="Дата" error="Неверный формат даты" />
```

| Проп             | Тип                                  | По умолчанию              | Описание                                          |
| ---------------- | ------------------------------------ | ------------------------- | ------------------------------------------------- |
| `size`           | `'sm' \| 'md' \| 'lg'`               | `'md'`                    | Размер поля.                                      |
| `label`          | `ReactNode`                          | —                         | Подпись (снаружи или внутри при `floatingLabel`). |
| `floatingLabel`  | `boolean`                            | `false`                   | Плавающая подпись внутри поля.                    |
| `clearable`      | `boolean`                            | `false`                   | Кнопка очистки, когда поле не пустое.             |
| `passwordToggle` | `boolean`                            | `true` при `type="password"` | Переключатель видимости пароля.                |
| `leftSection` / `rightSection` | `ReactNode`           | —                         | Слоты слева / справа от поля.                     |
| `error`          | `ReactNode`                          | —                         | Текст ошибки (`data-invalid` + встряхивание).     |
| `description`    | `ReactNode`                          | —                         | Подсказка под полем.                              |
| `color`          | `string`                             | —                         | Шорткат перекраски акцента (`--nx-input-accent`). |
| `onClear`        | `() => void`                         | —                         | Колбэк после сброса значения.                     |
| `haptic`         | `boolean`                            | из конфига                | Отклик при очистке и ошибке.                      |
| `classNames`     | `InputClassNames`                    | —                         | Слоты: `root, label, wrapper, input, leftSection, rightSection, description, error`. |
| `...props`       | `InputHTMLAttributes<HTMLInputElement>` | —                      | Нативные атрибуты `<input>`.                      |

### `Select`

Выпадающий список с портальным меню (авто-переворот вверх), поиском, очисткой и мультивыбором.
Триггер повторяет геометрию `Input`.

```tsx
import { useState } from 'react';
import { Select } from '@nixadevelopment/ui';

const options = [
  { value: 'react', label: 'React' },
  { value: 'vue', label: 'Vue', description: 'Композиционный API' },
  { value: 'svelte', label: 'Svelte', disabled: true },
];

{/* Одиночный выбор */}
<Select options={options} label="Фреймворк" placeholder="Выберите…" />

{/* С поиском и очисткой */}
<Select options={options} searchable clearable defaultValue="react" />

{/* Мультивыбор */}
<Select
  options={options}
  multiple
  value={selected}
  onChange={(value: string[]) => setSelected(value)}
  label="Стек"
/>

{/* Ошибка */}
<Select options={options} error="Выберите значение" />
```

| Проп                 | Тип                                    | По умолчанию        | Описание                                          |
| -------------------- | -------------------------------------- | ------------------- | ------------------------------------------------- |
| `options`            | `SelectOption[]`                       | —                   | Список пунктов.                                   |
| `value`              | `string \| string[]`                   | —                   | Управляемое значение (`string[]` при `multiple`). |
| `defaultValue`       | `string \| string[]`                   | —                   | Начальное значение в неуправляемом режиме.        |
| `onChange`           | `(value: any) => void`                 | —                   | Колбэк смены значения (`string` или `string[]`).  |
| `placeholder`        | `string`                               | `'Выберите…'`       | Заглушка, пока ничего не выбрано.                 |
| `label` / `description` | `ReactNode`                         | —                   | Подпись над триггером / подсказка под ним.        |
| `error`              | `ReactNode`                            | —                   | Текст ошибки (`data-invalid` + встряхивание).     |
| `leftSection`        | `ReactNode`                            | —                   | Слот слева от значения.                           |
| `size`               | `'sm' \| 'md' \| 'lg'`                 | `'md'`              | Размер триггера.                                  |
| `color`              | `string`                               | —                   | Шорткат перекраски (`--nx-select-accent`).        |
| `disabled`           | `boolean`                              | `false`             | Отключённое состояние.                            |
| `required`           | `boolean`                              | `false`             | Обязательное поле (звёздочка у подписи).          |
| `searchable`         | `boolean`                              | `false`             | Поиск по пунктам в меню.                          |
| `clearable`          | `boolean`                              | `false`             | Кнопка очистки выбранного.                        |
| `multiple`           | `boolean`                              | `false`             | Мультивыбор (чипы с удалением).                   |
| `nothingFoundMessage`| `ReactNode`                            | `'Ничего не найдено'` | Сообщение пустого результата поиска.           |
| `haptic`             | `boolean`                              | из конфига          | Отклик при выборе/очистке.                        |
| `classNames`         | `SelectClassNames`                     | —                   | Слоты: `root, label, trigger, dropdown, option, search, description, error`. |
| `...props`           | `HTMLAttributes<HTMLDivElement>`       | —                   | Нативные атрибуты триггера.                       |

`SelectOption`: `{ value: string; label: ReactNode; description?: ReactNode; icon?: ReactNode; disabled?: boolean }`.

### `Drawer`

Выдвижная панель / шторка с любого края (`bottom` / `right` / `left`). Закрывается свайпом,
кликом по оверлею или по `Escape`. Рендерится порталом в `document.body` (безопасно для SSR).

```tsx
import { useState } from 'react';
import { Drawer, FillButton } from '@nixadevelopment/ui';

export function Filters() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <FillButton onClick={() => setOpen(true)}>Фильтры</FillButton>

      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        side="bottom"
        title="Фильтры"
        description="Настройте выдачу под себя"
        footer={<FillButton onClick={() => setOpen(false)}>Применить</FillButton>}
      >
        {/* содержимое */}
      </Drawer>
    </>
  );
}
```

| Проп                  | Тип                                            | По умолчанию | Описание                                            |
| --------------------- | ---------------------------------------------- | ------------ | --------------------------------------------------- |
| `open`                | `boolean`                                      | —            | Открыта ли шторка.                                  |
| `onClose`             | `() => void`                                   | —            | Колбэк закрытия (оверлей, `Escape`, кнопка, свайп). |
| `side`                | `'bottom' \| 'right' \| 'left'`                | `'right'`    | Сторона выезда.                                     |
| `size`                | `'sm' \| 'md' \| 'lg' \| 'full' \| number \| string` | `'md'`  | Размер панели (пресет, px или CSS-длина).           |
| `title` / `description` | `ReactNode`                                  | —            | Заголовок и описание в шапке.                       |
| `footer`              | `ReactNode`                                    | —            | Подвал, прилипающий к низу панели.                  |
| `withCloseButton`     | `boolean`                                      | `true`       | Кнопка закрытия в шапке.                            |
| `closeOnOverlayClick` | `boolean`                                      | `true`       | Закрывать по клику на оверлей.                      |
| `closeOnEscape`       | `boolean`                                      | `true`       | Закрывать по `Escape`.                              |
| `lockScroll`          | `boolean`                                      | `true`       | Блокировать прокрутку `body` (с компенсацией скроллбара). |
| `swipeable`           | `boolean`                                      | `true`       | Свайп-закрытие за шапку / ручку.                    |
| `haptic`              | `boolean`                                      | из конфига   | Отклик при открытии и закрытии свайпом.             |
| `classNames`          | `DrawerClassNames`                             | —            | Слоты: `overlay, panel, handle, header, title, description, body, footer`. |
| `...props`            | `HTMLAttributes<HTMLDivElement>`               | —            | Нативные атрибуты панели.                           |

### `CloseButton` + `XIcon`

`CloseButton` — готовая кнопка закрытия на базе анимированной иконки `XIcon`. Анимация
запускается от наведения на всю область кнопки.

```tsx
import { CloseButton, XIcon } from '@nixadevelopment/ui';

<CloseButton onClick={handleClose} aria-label="Закрыть" />

{/* Крупнее и с кастомным размером иконки */}
<CloseButton size="lg" iconSize={20} onClick={handleClose} />

{/* Отдельная иконка */}
<XIcon size={20} color="var(--nx-fg-muted)" />
```

`CloseButton`:

| Проп         | Тип                                             | По умолчанию | Описание                              |
| ------------ | ----------------------------------------------- | ------------ | ------------------------------------- |
| `size`       | `'sm' \| 'md' \| 'lg' \| number`                | `'md'`       | Размер кнопки (пресет или px).        |
| `iconSize`   | `number`                                        | под `size`   | Размер иконки, px.                    |
| `duration`   | `number`                                        | —            | Длительность анимации иконки, с.      |
| `isAnimated` | `boolean`                                       | `true`       | Анимировать иконку при наведении.     |
| `classNames` | `CloseButtonClassNames`                         | —            | Слоты: `button, icon`.                |
| `...props`   | `ButtonHTMLAttributes<HTMLButtonElement>`       | —            | Нативные атрибуты.                    |

`XIcon`:

| Проп         | Тип      | По умолчанию | Описание                              |
| ------------ | -------- | ------------ | ------------------------------------- |
| `size`       | `number` | `24`         | Размер иконки, px.                    |
| `duration`   | `number` | `1`          | Длительность анимации, с.             |
| `isAnimated` | `boolean`| `true`       | Анимировать при наведении.            |
| `color`      | `string` | `currentColor` | Цвет иконки.                        |

`ref` у `XIcon` — это `XIconHandle` c методами `startAnimation()`, `stopAnimation()`, `tapAnimation()`.

### `EyeButton` + `EyeIcon`

`EyeButton` — готовая кнопка-переключатель видимости на базе анимированной иконки `EyeIcon`
(открытый глаз / перечёркнутый).

```tsx
import { useState } from 'react';
import { EyeButton, EyeIcon } from '@nixadevelopment/ui';

export function Reveal() {
  const [open, setOpen] = useState(true);

  return (
    <>
      <EyeButton isOpen={open} onClick={() => setOpen((v) => !v)} />

      {/* Отдельная иконка */}
      <EyeIcon isOpen={open} size={20} />
    </>
  );
}
```

`EyeButton`:

| Проп         | Тип                                            | По умолчанию | Описание                                       |
| ------------ | ---------------------------------------------- | ------------ | ---------------------------------------------- |
| `isOpen`     | `boolean`                                      | `true`       | Глаз открыт (`true`) или перечёркнут (`false`).|
| `size`       | `'sm' \| 'md' \| 'lg' \| number`               | `'md'`       | Размер кнопки (пресет или px).                 |
| `iconSize`   | `number`                                       | под `size`   | Размер иконки, px.                             |
| `duration`   | `number`                                       | —            | Длительность анимации иконки, с.               |
| `isAnimated` | `boolean`                                      | `true`       | Анимировать при наведении и переключении.      |
| `haptic`     | `boolean`                                      | из конфига   | Тактильный отклик при переключении.            |
| `classNames` | `EyeButtonClassNames`                          | —            | Слоты: `button, icon`.                         |
| `...props`   | `ButtonHTMLAttributes<HTMLButtonElement>`      | —            | Нативные атрибуты.                             |

`EyeIcon`:

| Проп         | Тип       | По умолчанию | Описание                                       |
| ------------ | --------- | ------------ | ---------------------------------------------- |
| `isOpen`     | `boolean` | `true`       | Глаз открыт (`true`) или перечёркнут (`false`).|
| `size`       | `number`  | `18`         | Размер иконки, px.                             |
| `duration`   | `number`  | `0.4`        | Длительность анимации, с.                      |
| `isAnimated` | `boolean` | `true`       | Анимировать иконку.                            |
| `color`      | `string`  | `currentColor` | Цвет иконки.                                 |

`ref` у `EyeIcon` — это `EyeIconHandle` c методами `startAnimation()` и `stopAnimation()`
(управление морганием верхнего века).

---

## Кастомизация

Базовые стили живут в `@layer components`, поэтому переопределяются без `!important`.
Есть четыре независимых способа:

### 1. `className` — шорткат к корню

```tsx
<FillButton className="my-cta">Купить</FillButton>
```

### 2. `classNames` — карта классов для слотов

```tsx
<Input
  label="E-mail"
  classNames={{ wrapper: 'my-field', input: 'my-field__input', label: 'my-field__label' }}
/>
```

### 3. `data-*` атрибуты состояний

Компоненты отражают состояние в разметке, поэтому внешний CSS может на него реагировать:

| Компонент    | Атрибуты                                                                                  |
| ------------ | ----------------------------------------------------------------------------------------- |
| `CapsuleTabs`| `data-active` на табах; класс `nx-capsule-tabs--scrollable` при скролле.                   |
| `Switch`     | `data-size`, `data-checked`, `data-label-position`, `data-disabled`.                       |
| `Input`      | `data-size`, `data-floating`, `data-floated`, `data-invalid`, `data-disabled`.             |
| `Select`     | `data-size`, `data-open`, `data-invalid`, `data-disabled`, `data-multiple`; в меню `data-placement`; у пунктов `data-highlighted`, `data-selected`, `data-disabled`. |
| `Drawer`     | `data-side`, `data-size` на панели.                                                        |
| `Toast`      | `data-variant` на карточке и иконке; `data-position` на вьюпорте.                          |
| `FillButton` | `data-size`.                                                                               |
| `CloseButton` / `EyeButton` | `data-size`; у `EyeButton` — `data-open`.                                   |

```css
.nx-switch[data-disabled='true'] {
  opacity: 0.5;
}

.nx-input[data-invalid='true'] .nx-input__wrapper {
  box-shadow: 0 0 0 3px var(--nx-coral-soft);
}
```

### 4. Локальные CSS-переменные

Точечная перекраска и подгонка геометрии без написания классов:

| Компонент    | Переменные                                                       |
| ------------ | ---------------------------------------------------------------- |
| `FillButton` | `--nx-fill-btn-accent`, `--nx-fill-btn-glow`.                    |
| `Switch`     | `--nx-switch-accent`, `--nx-switch-padding`.                     |
| `Input`      | `--nx-input-accent` (и прочие `--nx-input-*`).                   |
| `Select`     | `--nx-select-accent` (и прочие `--nx-select-*`).                 |
| `Drawer`     | `--nx-drawer-size`.                                              |
| `CapsuleTabs`| `--nx-capsule-tabs-radius`, `--nx-capsule-tabs-padding`.         |
| `CloseButton`| `--nx-close-button-size`.                                        |
| `EyeButton`  | `--nx-eye-btn-size`.                                             |

```tsx
<FillButton style={{ '--nx-fill-btn-glow': '0 0 0 4px var(--nx-cyan-soft)' } as React.CSSProperties}>
  Кастомный ореол
</FillButton>
```

## Разработка

```bash
npm install       # установка зависимостей
npm run dev       # демо-стенд (Vite)
npm run lint      # линтинг через oxlint
npm run build:lib # сборка библиотеки в dist/ (tsup + Tailwind CLI + tsc .d.ts)
npm run build     # типизация + сборка демо
```

Перед созданием или правкой компонента прочитайте [`CONTRACTS.md`](./CONTRACTS.md) и если вы ИИ агент, то 
[`AGENTS.md`](./AGENTS.md).

## Лицензия

GPL-3.0
