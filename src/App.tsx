import { useState } from "react";
import type { CSSProperties } from "react";
import { Drawer, FillButton, CapsuleTabs, CloseButton, EyeButton, EyeIcon, Input, NixaProvider, Select, Switch, useToast, XIcon } from "./lib";
import type { CapsuleTabItem, DrawerSide, NixaTheme, SelectOption, ToastPosition } from "./lib";

const swatches = [
  { name: "Brand", varName: "--nx-accent" },
  { name: "Pink", varName: "--nx-pink" },
  { name: "Cyan", varName: "--nx-cyan" },
  { name: "Mint", varName: "--nx-mint" },
  { name: "Amber", varName: "--nx-amber" },
  { name: "Coral", varName: "--nx-coral" },
  { name: "Indigo", varName: "--nx-indigo" },
];

/* --- Значение `theme.radius` по умолчанию (совпадает с `--nx-radius-k`) --- */
const DEFAULT_RADIUS = 0.28;

/* --- Быстрые кнопки крайних и типовых значений коэффициента скругления --- */
const radiusQuickValues = [0, 0.28, 0.5, 1];

/* --- Пресеты темы для живого переключения палитры ---
 * Производные токены (`--nx-surface-elevated`, `--nx-surface-hover`,
 * `--nx-fg-muted`, `--nx-fg-subtle`, `--nx-shadow-glow`) считаются через
 * `color-mix()` от базовых переменных, поэтому достаточно переопределить
 * базовые цвета — контраст Toast, CloseButton, CapsuleTabs и FillButton
 * сохраняется автоматически. */
type ThemeKey = "dark" | "taiga" | "cyber" | "mono" | "terracotta" | "ocean";

const themePresets: Record<ThemeKey, { label: string; theme: NixaTheme }> = {
  dark: {
    label: "Тёмная (Nixa)",
    theme: {
      bg: "#0c0a12",
      surface: "#15121f",
      border: "rgba(168, 100, 235, 0.16)",
      fg: "#f6f4fa",
      accent: "#a864eb",
      accentFg: "#ffffff",
    },
  },
  taiga: {
    label: "Тайга (Светлая)",
    theme: {
      bg: "#f5f4ef",       // тёплый молочно-белый (известняк / туман)
      surface: "#ebe9e1",  // мягкий светлый камень для поверхностей
      border: "#d4d0c5",   // деликатная скальная граница
      fg: "#1e2421",       // глубокий хвойно-графитовый текст
      accent: "#2c4a3e",   // тёмная хвоя / мокрый базальт
      accentFg: "#f5f4ef", // светлый текст поверх тёмно-хвойного акцента
    },
  },
  cyber: {
    label: "Киберпанк (Яркий акцент)",
    theme: {
      bg: "#08090d",       // глубокий угольно-синий
      surface: "#11141d",  // тёмный металл
      border: "rgba(0, 240, 255, 0.22)",
      fg: "#e6f7ff",
      accent: "#00f0ff",   // очень светлый неоновый циан
      accentFg: "#08090d", // обязательно тёмный текст поверх яркого неона
    },
  },
  mono: {
    label: "Строгий монохром",
    theme: {
      bg: "#09090b",
      surface: "#141417",
      border: "rgba(255, 255, 255, 0.12)",
      fg: "#fafafa",
      accent: "#fafafa",   // чистый белый акцент
      accentFg: "#09090b", // инверсный чёрный текст
    },
  },
  terracotta: {
    label: "Песок и глина (Тёплая)",
    theme: {
      bg: "#fbf7f2",       // тёплый пергамент
      surface: "#f2ebe1",  // светлый песчаник
      border: "#dfd3c3",
      fg: "#2d241e",       // тёмный эспрессо
      accent: "#c85a32",   // обожжённая терракота
      accentFg: "#fbf7f2",
    },
  },
  ocean: {
    label: "Глубокий океан",
    theme: {
      bg: "#06131c",       // ночная вода
      surface: "#0c202e",  // глубокий сине-зелёный
      border: "rgba(56, 189, 248, 0.18)",
      fg: "#f0f9ff",
      accent: "#38bdf8",   // ледяной голубой
      accentFg: "#06131c",
    },
  },
};

/* --- Цветовые токены, доступные в живом редакторе темы --- */
type ColorTokenKey = "accent" | "accentFg" | "bg" | "surface" | "fg" | "border";

const colorTokenFields: Array<{ key: ColorTokenKey; label: string }> = [
  { key: "accent", label: "accent" },
  { key: "accentFg", label: "accentFg" },
  { key: "bg", label: "bg" },
  { key: "surface", label: "surface" },
  { key: "fg", label: "fg" },
  { key: "border", label: "border" },
];

/* --- Позиции вьюпорта уведомлений для проверки вылета и свайпа из углов --- */
const toastPositions: ToastPosition[] = [
  "top-center",
  "top-right",
  "bottom-center",
  "bottom-right",
];

/* --- Утилиты живого редактора --- */

/** Ограничивает коэффициент скругления диапазоном `0..1`. */
const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));

/**
 * Приводит произвольную CSS-строку цвета к `#rrggbb`, который понимает
 * `<input type="color">`. Поддерживает `#rgb`, `#rrggbb`, `#rrggbbaa`,
 * `rgb()` и `rgba()`; для остальных значений возвращает `fallback`.
 */
function toHexColor(value: string | undefined, fallback = "#000000"): string {
  if (!value) return fallback;
  const raw = value.trim();

  const hex = raw.match(/^#([0-9a-f]{3,8})$/i);
  if (hex) {
    let h = hex[1];
    if (h.length === 3 || h.length === 4) {
      h = h
        .split("")
        .map((c) => c + c)
        .join("");
    }
    return `#${h.slice(0, 6).toLowerCase()}`;
  }

  const rgb = raw.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/i);
  if (rgb) {
    const channels = rgb.slice(1, 4).map((n) => {
      const v = Math.round(Number.parseFloat(n));
      return Math.min(255, Math.max(0, v))
        .toString(16)
        .padStart(2, "0");
    });
    return `#${channels.join("")}`;
  }

  return fallback;
}

/** Собирает готовый JSX-сниппет `<NixaProvider theme={...}>` из текущего стейта. */
function buildThemeSnippet(theme: NixaTheme): string {
  const entries: Array<[string, string | number]> = [
    ["radius", theme.radius ?? DEFAULT_RADIUS],
    ["accent", theme.accent ?? ""],
    ["accentFg", theme.accentFg ?? ""],
    ["bg", theme.bg ?? ""],
    ["surface", theme.surface ?? ""],
    ["border", theme.border ?? ""],
    ["fg", theme.fg ?? ""],
  ];

  const body = entries
    .map(
      ([key, value]) =>
        `  ${key}: ${typeof value === "number" ? value : JSON.stringify(value)},`,
    )
    .join("\n");

  return `<NixaProvider theme={{\n${body}\n}}>`;
}

/* --- Стили панели управления темой (на токенах темы) --- */

const panelStyle: CSSProperties = {
  background: "var(--nx-surface)",
  border: "1px solid var(--nx-border)",
  borderRadius: "var(--nx-r-lg)",
  padding: 20,
  color: "var(--nx-fg)",
};

const fieldLabelStyle: CSSProperties = {
  fontSize: 12,
  fontWeight: 600,
  textTransform: "uppercase",
  letterSpacing: 0.6,
  color: "var(--nx-fg-subtle)",
  marginBottom: 10,
};

const inputStyle: CSSProperties = {
  background: "var(--nx-surface-elevated)",
  border: "1px solid var(--nx-border)",
  borderRadius: "var(--nx-r-sm)",
  color: "var(--nx-fg)",
  font: "inherit",
  fontSize: 13,
  padding: "7px 10px",
  outline: "none",
};

const codeStyle: CSSProperties = {
  margin: 0,
  padding: 14,
  maxWidth: "100%",
  borderRadius: "var(--nx-r-md)",
  border: "1px solid var(--nx-border)",
  background: "var(--nx-surface-elevated)",
  color: "var(--nx-fg)",
  fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
  fontSize: 12,
  lineHeight: 1.5,
  whiteSpace: "pre",
  overflowX: "auto",
};

/** Стиль «чипа» (пресеты, быстрые значения, позиции тостов). */
function chipStyle(active: boolean): CSSProperties {
  return {
    padding: "8px 14px",
    borderRadius: "var(--nx-r-sm)",
    border: `1px solid ${active ? "var(--nx-accent)" : "var(--nx-border)"}`,
    background: active
      ? "color-mix(in srgb, var(--nx-accent) 16%, transparent)"
      : "transparent",
    color: active ? "var(--nx-fg)" : "var(--nx-fg-muted)",
    font: "inherit",
    fontSize: 13,
    fontWeight: 600,
    cursor: "pointer",
  };
}

/* --- Мини-иконки для демонстрации Dockbar (без внешних зависимостей) --- */

interface DemoIconProps {
  size?: number | string;
  className?: string;
  style?: CSSProperties;
}

const svgProps = ({ size = 22, className, style }: DemoIconProps) => ({
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  className,
  style,
  "aria-hidden": true,
});

const HomeIcon = (props: DemoIconProps) => (
  <svg {...svgProps(props)}>
    <path d="M3 10.4 12 3l9 7.4" />
    <path d="M5.5 9.3V21h13V9.3" />
  </svg>
);

const SearchIcon = (props: DemoIconProps) => (
  <svg {...svgProps(props)}>
    <circle cx="11" cy="11" r="6.5" />
    <path d="m20 20-3.6-3.6" />
  </svg>
);

const ActivityIcon = (props: DemoIconProps) => (
  <svg {...svgProps(props)}>
    <path d="M3 12h4l3 8 4-16 3 8h4" />
  </svg>
);

const ProfileIcon = (props: DemoIconProps) => (
  <svg {...svgProps(props)}>
    <circle cx="12" cy="8" r="4" />
    <path d="M4.5 21c1.6-4 4.2-6 7.5-6s5.9 2 7.5 6" />
  </svg>
);

/* --- Компактные иконки внутри бегунка Switch (масштаб задаёт CSS: 1em) --- */

const svgEmProps = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2.4,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

const SunIcon = () => (
  <svg {...svgEmProps}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  </svg>
);

const MoonIcon = () => (
  <svg {...svgEmProps}>
    <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />
  </svg>
);

const CheckMarkIcon = () => (
  <svg {...svgEmProps} strokeWidth={3}>
    <path d="m5 13 4 4L19 7" />
  </svg>
);

const CrossMarkIcon = () => (
  <svg {...svgEmProps} strokeWidth={3}>
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
);

/* --- Данные демо --- */

const classicTabs: CapsuleTabItem[] = [
  { id: "overview", label: "Обзор" },
  { id: "analytics", label: "Аналитика" },
  { id: "reports", label: "Отчёты" },
  { id: "members", label: "Участники" },
  { id: "integrations", label: "Интеграции" },
  { id: "billing", label: "Оплата" },
  { id: "settings", label: "Настройки", disabled: true },
];

const dockTabs: CapsuleTabItem[] = [
  { id: "home", icon: HomeIcon },
  { id: "search", icon: SearchIcon },
  { id: "activity", icon: ActivityIcon },
  { id: "profile", icon: ProfileIcon },
];

/* --- Дополнительные наборы данных для прогона всех вариантов --- */

const shortTabs: CapsuleTabItem[] = [
  { id: "a", label: "Первый" },
  { id: "b", label: "Второй" },
  { id: "c", label: "Третий" },
];

const iconLabelTabs: CapsuleTabItem[] = [
  { id: "home", label: "Дом", icon: HomeIcon },
  { id: "search", label: "Поиск", icon: SearchIcon },
  { id: "activity", label: "Активность", icon: ActivityIcon },
  { id: "profile", label: "Профиль", icon: ProfileIcon },
];

const singleTab: CapsuleTabItem[] = [{ id: "only", label: "Единственный" }];

const manyTabs: CapsuleTabItem[] = Array.from({ length: 14 }, (_, i) => ({
  id: `t${i + 1}`,
  label: `Таб ${i + 1}`,
}));

const badgeStyle: CSSProperties = {
  display: "inline-block",
  marginLeft: 6,
  padding: "1px 7px",
  borderRadius: 999,
  fontSize: 11,
  background: 'color-mix(in srgb, currentColor 14%, transparent)',
  color: 'currentColor',
};

const nodeLabelTabs: CapsuleTabItem[] = [
  { id: "inbox", label: <>Входящие <span style={badgeStyle}>3</span></> },
  { id: "sent", label: "Отправленные" },
  { id: "drafts", label: <>Черновики <span style={badgeStyle}>12</span></> },
];

const disabledTabs: CapsuleTabItem[] = [
  { id: "a", label: "Доступно" },
  { id: "b", label: "Заблокировано", disabled: true },
  { id: "c", label: "Тоже доступно" },
];

/* --- Секция тестирования системы уведомлений useToast --- */

function ToastDemo() {
  const { toast } = useToast();

  return (
    <section style={{ marginBottom: 40 }}>
      <h2 style={{ fontSize: 14, textTransform: "uppercase", letterSpacing: 1, color: "var(--nx-fg-subtle)", marginBottom: 16 }}>
        Toast — уведомления (useToast)
      </h2>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        <FillButton onClick={() => toast("Нейтральное уведомление")}>default</FillButton>
        <FillButton
          color="var(--nx-mint)"
          onClick={() =>
            toast.success({ title: "Успех", description: "Изменения сохранены" })
          }
        >
          success
        </FillButton>
        <FillButton
          color="var(--nx-coral)"
          onClick={() =>
            toast.error({ title: "Ошибка", description: "Не удалось сохранить данные" })
          }
        >
          error
        </FillButton>
        <FillButton color="var(--nx-cyan)" onClick={() => toast.info("Полезная подсказка")}>
          info
        </FillButton>
      </div>
    </section>
  );
}

/* --- Секция тестирования компонента Switch --- */

function SwitchDemo() {
  const [notify, setNotify] = useState(true);
  const [theme, setTheme] = useState(true);

  return (
    <section style={{ marginBottom: 40 }}>
      <h2 style={{ fontSize: 14, textTransform: "uppercase", letterSpacing: 1, color: "var(--nx-fg-subtle)", marginBottom: 16 }}>
        Switch — переключатель с живой физикой
      </h2>
      <p style={{ color: "var(--nx-fg-muted)", fontSize: 13, marginBottom: 16 }}>
        Зажмите трек мышью или пальцем: бегунок плавно растягивается на 28%, а во
        включённом состоянии тянется влево, оставаясь прижатым к правому отступу.
        Отпустите — пружина возвращает его на место. Клик по подписи тоже
        переключает состояние.
      </p>

      {/* --- Размеры --- */}
      <div style={{ display: "flex", gap: 28, flexWrap: "wrap", alignItems: "center", marginBottom: 24 }}>
        <Switch size="sm" defaultChecked label="sm" />
        <Switch size="md" defaultChecked label="md" />
        <Switch size="lg" defaultChecked label="lg" />
      </div>

      {/* --- Подписи и описание --- */}
      <div style={{ display: "flex", gap: 40, flexWrap: "wrap", marginBottom: 24 }}>
        <Switch
          checked={notify}
          onCheckedChange={setNotify}
          label="Уведомления"
          description="Пуши о новых сообщениях и событиях"
        />
        <Switch
          defaultChecked
          labelPosition="left"
          label="Автосохранение"
          description="Черновики сохраняются каждые 30 секунд"
        />
      </div>

      {/* --- Иконки внутри бегунка --- */}
      <div style={{ display: "flex", gap: 32, flexWrap: "wrap", alignItems: "center", marginBottom: 24 }}>
        <Switch
          checked={theme}
          onCheckedChange={setTheme}
          size="md"
          uncheckedIcon={<SunIcon />}
          checkedIcon={<MoonIcon />}
          label="Тема"
          description="Солнце / луна"
        />
        <Switch
          defaultChecked
          size="lg"
          uncheckedIcon={<CrossMarkIcon />}
          checkedIcon={<CheckMarkIcon />}
          label="Согласие"
          description="Галочка / крестик"
        />
      </div>

      {/* --- Кастомные цвета и disabled --- */}
      <div style={{ display: "flex", gap: 28, flexWrap: "wrap", alignItems: "center" }}>
        <Switch defaultChecked color="var(--nx-mint)" label="Мята" />
        <Switch defaultChecked color="var(--nx-coral)" label="Коралл" />
        <Switch defaultChecked color="var(--nx-cyan)" label="Циан" />
        <Switch disabled label="Disabled" />
        <Switch disabled defaultChecked label="Disabled (on)" />
      </div>

      <p style={{ color: "var(--nx-fg-muted)", fontSize: 13, marginTop: 16 }}>
        Уведомления (управляемый режим): <strong style={{ color: "var(--nx-fg)" }}>{String(notify)}</strong>
      </p>
    </section>
  );
}

/* --- Секция тестирования EyeIcon и EyeButton --- */

function EyeDemo() {
  const [open, setOpen] = useState(true);
  const toggle = () => setOpen((prev) => !prev);

  return (
    <section style={{ marginBottom: 40 }}>
      <h2 style={{ fontSize: 14, textTransform: "uppercase", letterSpacing: 1, color: "var(--nx-fg-subtle)", marginBottom: 16 }}>
        EyeIcon и EyeButton
      </h2>
      <p style={{ color: "var(--nx-fg-muted)", fontSize: 13, marginBottom: 16 }}>
        Наведите курсор: веко моргает, а при клике иконка делает микро-импульс.
        Состояние переключает зрачок и диагональную перечёркивающую линию.
      </p>
      <div style={{ display: "flex", alignItems: "center", gap: 20, flexWrap: "wrap", marginBottom: 16 }}>
        <EyeIcon size={18} isOpen={open} />
        <EyeIcon size={24} isOpen={open} />
        <EyeIcon size={32} isOpen={!open} duration={0.6} />
        <span style={{ width: 1, height: 28, background: "var(--nx-border)" }} />
        <EyeButton size="sm" isOpen={open} onClick={toggle} />
        <EyeButton size="md" isOpen={open} onClick={toggle} />
        <EyeButton size="lg" isOpen={open} onClick={toggle} />
        <EyeButton size={44} iconSize={20} isOpen={open} onClick={toggle} />
        <EyeButton size="md" isAnimated={false} isOpen={open} onClick={toggle} />
      </div>
      <p style={{ color: "var(--nx-fg-muted)", fontSize: 13 }}>
        Состояние: <strong style={{ color: "var(--nx-fg)" }}>{open ? "открыт" : "закрыт"}</strong>
      </p>
    </section>
  );
}

/* --- Секция тестирования компонента Input --- */

function InputDemo() {
  const [email, setEmail] = useState("hello@nixa.dev");
  const [password, setPassword] = useState("secret123");
  const [search, setSearch] = useState("");
  const [amount, setAmount] = useState("1200");
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);

  // Показывает и меняет текст ошибки, чтобы заценить встряхивание и выезд блока.
  const triggerError = () => {
    setError((prev) =>
      prev ? "Слишком короткое имя (минимум 3 символа)" : "Поле обязательно для заполнения",
    );
  };

  const hintStyle: CSSProperties = {
    color: "var(--nx-fg-muted)",
    fontSize: 13,
    marginBottom: 16,
  };

  return (
    <section style={{ marginBottom: 40 }}>
      <h2 style={{ fontSize: 14, textTransform: "uppercase", letterSpacing: 1, color: "var(--nx-fg-subtle)", marginBottom: 16 }}>
        Input — текстовое поле с плавающей подписью
      </h2>
      <p style={hintStyle}>
        Три размера, классическая и плавающая подпись, очистка, глазок для пароля,
        слоты <code>leftSection</code> / <code>rightSection</code> и живое состояние
        ошибки: обёртка делает пружинное встряхивание, а текст плавно выезжает.
      </p>

      <div style={{ display: "grid", gap: 20, maxWidth: 420 }}>
        {/* --- Размеры --- */}
        <Input size="sm" label="Small" placeholder="sm — 36px" />
        <Input size="md" label="Medium" placeholder="md — 44px (по умолчанию)" />
        <Input size="lg" label="Large" placeholder="lg — 52px" />

        {/* --- Плавающая подпись --- */}
        <Input floatingLabel label="Плавающая подпись" placeholder="Введите текст…" />
        <Input floatingLabel label="Обязательное поле" required placeholder="С акцентной звёздочкой" />

        {/* --- Управляемое поле + очистка --- */}
        <Input
          label="E-mail"
          type="email"
          clearable
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          onClear={() => setEmail("")}
          leftSection={<SearchIcon size={18} />}
          description="Нажмите на крестик, чтобы очистить — работает и в управляемом режиме."
        />

        {/* --- Пароль с глазком --- */}
        <Input
          label="Пароль"
          type="password"
          clearable
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        {/* --- Слоты слева и справа --- */}
        <Input
          label="Поиск"
          placeholder="Что ищем?"
          clearable
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          leftSection={<SearchIcon size={18} />}
          rightSection={<span style={{ fontSize: 12, fontWeight: 600 }}>⌘K</span>}
        />

        <Input
          label="Сумма"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          leftSection={<span style={{ fontSize: 14, fontWeight: 700 }}>$</span>}
          rightSection={<span style={{ fontSize: 12 }}>USD</span>}
        />

        {/* --- Состояние ошибки --- */}
        <Input
          label="Имя пользователя"
          floatingLabel
          clearable
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={error ?? undefined}
          description="От 3 до 20 символов, без пробелов"
        />
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          <FillButton color="var(--nx-coral)" onClick={triggerError}>
            Вызвать ошибку
          </FillButton>
          <FillButton color="var(--nx-mint)" onClick={() => setError(null)}>
            Убрать ошибку
          </FillButton>
        </div>

        {/* --- Отключённое состояние --- */}
        <Input label="Отключено" defaultValue="Недоступно" disabled />
        <Input
          floatingLabel
          label="Отключено (floating)"
          defaultValue="Недоступно"
          disabled
          clearable
        />

        {/* --- Кастомный акцент --- */}
        <Input
          label="Кастомный акцент"
          color="var(--nx-cyan)"
          placeholder="color=&quot;var(--nx-cyan)&quot;"
          clearable
        />
      </div>
    </section>
  );
}

/* --- Секция тестирования компонента Select --- */

const selectSimpleOptions: SelectOption[] = [
  { value: "ts", label: "TypeScript" },
  { value: "rust", label: "Rust" },
  { value: "go", label: "Go" },
  { value: "python", label: "Python" },
];

const selectRichOptions: SelectOption[] = [
  {
    value: "ts",
    label: "TypeScript",
    description: "Типизированный JavaScript",
    icon: <ActivityIcon size={18} />,
  },
  {
    value: "rust",
    label: "Rust",
    description: "Безопасность памяти без GC",
    icon: <ProfileIcon size={18} />,
  },
  {
    value: "go",
    label: "Go",
    description: "Простая конкурентность",
    icon: <HomeIcon size={18} />,
  },
  {
    value: "python",
    label: "Python",
    description: "Данные и скрипты",
    icon: <SearchIcon size={18} />,
  },
  {
    value: "cobol",
    label: "COBOL",
    description: "Легаси-системы (недоступно)",
    disabled: true,
  },
];

function SelectDemo() {
  const [basic, setBasic] = useState("ts");
  const [rich, setRich] = useState("rust");
  const [searchValue, setSearchValue] = useState("");
  const [multi, setMulti] = useState<string[]>(["ts", "go"]);
  const [errorValue, setErrorValue] = useState("");
  const [selectError, setSelectError] = useState<string | null>(null);

  return (
    <section style={{ marginBottom: 40 }}>
      <h2 style={{ fontSize: 14, textTransform: "uppercase", letterSpacing: 1, color: "var(--nx-fg-subtle)", marginBottom: 16 }}>
        Select — выпадающий список
      </h2>
      <p style={{ color: "var(--nx-fg-muted)", fontSize: 13, marginBottom: 16 }}>
        Триггер повторяет геометрию <code>Input</code>: три размера, единый контур
        при фокусе и встряхивание при ошибке. Шеврон упруго разворачивается, а
        меню рендерится порталом — не обрезается контейнерами и автоматически
        переворачивается вверх у нижнего края экрана.
      </p>

      <div style={{ display: "grid", gap: 20, maxWidth: 420 }}>
        {/* --- Базовый одиночный выбор --- */}
        <Select
          label="Язык"
          placeholder="Выберите язык…"
          options={selectSimpleOptions}
          value={basic}
          onChange={setBasic}
          description="Базовый одиночный выбор."
        />

        {/* --- Пункты с иконками и описанием --- */}
        <Select
          label="Технология (с иконками)"
          placeholder="Выберите технологию…"
          options={selectRichOptions}
          value={rich}
          onChange={setRich}
          description="Иконка слева, подпись и описание, акцентная галочка у выбранного."
        />

        {/* --- Поиск + очистка --- */}
        <Select
          label="Поиск и очистка"
          placeholder="Найди язык…"
          options={selectRichOptions}
          value={searchValue}
          onChange={setSearchValue}
          searchable
          clearable
          nothingFoundMessage="Нет совпадений"
          description="Поле поиска с автофокусом; крестик очищает значение."
        />

        {/* --- Мультивыбор --- */}
        <Select
          label="Стек (мультивыбор)"
          placeholder="Выберите технологии…"
          options={selectRichOptions}
          value={multi}
          onChange={setMulti}
          multiple
          clearable
          description="Выбранные пункты — теги с крестиком; меню не закрывается."
        />

        {/* --- Состояние ошибки --- */}
        <Select
          label="Обязательное поле"
          placeholder="Выберите значение…"
          options={selectSimpleOptions}
          value={errorValue}
          onChange={(value) => {
            setErrorValue(value);
            setSelectError(null);
          }}
          required
          error={selectError ?? undefined}
          description="Отправьте форму, чтобы увидеть встряхивание и выезд ошибки."
        />
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          <FillButton color="var(--nx-coral)" onClick={() => setSelectError("Выберите значение из списка")}>
            Вызвать ошибку
          </FillButton>
          <FillButton color="var(--nx-mint)" onClick={() => setSelectError(null)}>
            Убрать ошибку
          </FillButton>
        </div>

        {/* --- Размеры --- */}
        <Select size="sm" label="sm — 36px" placeholder="Small" options={selectSimpleOptions} />
        <Select size="lg" label="lg — 52px" placeholder="Large" options={selectSimpleOptions} />

        {/* --- Кастомный акцент --- */}
        <Select
          label="Кастомный акцент"
          color="var(--nx-cyan)"
          placeholder="color=&quot;var(--nx-cyan)&quot;"
          options={selectSimpleOptions}
        />

        {/* --- Отключённое состояние --- */}
        <Select label="Отключено" options={selectSimpleOptions} value="ts" disabled />
      </div>
    </section>
  );
}

/* --- Секция тестирования компонента Drawer --- */

const drawerTextStyle: CSSProperties = {
  color: "var(--nx-fg-muted)",
  fontSize: 14,
  lineHeight: 1.55,
  margin: 0,
};

const drawerListItemStyle: CSSProperties = {
  padding: "12px 14px",
  borderRadius: "var(--nx-r-md)",
  border: "1px solid var(--nx-border)",
  background: "var(--nx-surface-hover)",
  color: "var(--nx-fg)",
  fontSize: 14,
};

function DrawerDemo() {
  const { toast } = useToast();

  // Один стейт на боковые панели: одновременно открыта только одна.
  const [openSide, setOpenSide] = useState<DrawerSide | null>(null);
  const [openBottom, setOpenBottom] = useState(false);
  const [openScroll, setOpenScroll] = useState(false);
  const [openForm, setOpenForm] = useState(false);

  // Данные формы внутри шторки — проверяем порталы Input / Select / Switch.
  const [formName, setFormName] = useState("");
  const [formLang, setFormLang] = useState("ts");
  const [formNotify, setFormNotify] = useState(true);

  const closeSide = () => setOpenSide(null);

  return (
    <section style={{ marginBottom: 40 }}>
      <h2 style={{ fontSize: 14, textTransform: "uppercase", letterSpacing: 1, color: "var(--nx-fg-subtle)", marginBottom: 16 }}>
        Drawer — выдвижная панель / шторка
      </h2>
      <p style={{ color: "var(--nx-fg-muted)", fontSize: 13, marginBottom: 16 }}>
        Выезжает упругой пружиной с любого края и закрывается свайпом за шапку /
        ручку, кликом по оверлею или клавишей <code>Escape</code>. Свайп не
        перехватывает прокрутку длинного тела. Портал рендерит шторку в{" "}
        <code>document.body</code>, поэтому <code>Input</code>, <code>Select</code>{" "}
        и <code>Switch</code> внутри работают поверх неё.
      </p>

      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        <FillButton onClick={() => setOpenSide("right")}>Открыть справа</FillButton>
        <FillButton color="var(--nx-cyan)" onClick={() => setOpenSide("left")}>
          Открыть слева
        </FillButton>
        <FillButton color="var(--nx-mint)" onClick={() => setOpenBottom(true)}>
          Открыть снизу (ручка)
        </FillButton>
        <FillButton color="var(--nx-amber)" onClick={() => setOpenScroll(true)}>
          Длинный список + footer
        </FillButton>
        <FillButton color="var(--nx-coral)" onClick={() => setOpenForm(true)}>
          Форма (порталы поверх)
        </FillButton>
      </div>

      {/* --- Панель справа --- */}
      <Drawer
        open={openSide === "right"}
        onClose={closeSide}
        side="right"
        size="md"
        title="Панель справа"
        description={'side="right", size="md"'}
        footer={<FillButton onClick={closeSide}>Готово</FillButton>}
      >
        <p style={drawerTextStyle}>
          Потяните панель вправо за шапку — она закроется, если сдвиг превысил 30%
          ширины или скорость свайпа выше 500. Иначе пружина вернёт её на место.
        </p>
      </Drawer>

      {/* --- Панель слева --- */}
      <Drawer
        open={openSide === "left"}
        onClose={closeSide}
        side="left"
        size="sm"
        title="Панель слева"
        description={'side="left", size="sm"'}
      >
        <p style={drawerTextStyle}>
          Слева скругляются только правые углы. Свайп — влево, к краю экрана.
        </p>
      </Drawer>

      {/* --- Шторка снизу с ручкой-хваталка --- */}
      <Drawer
        open={openBottom}
        onClose={() => setOpenBottom(false)}
        side="bottom"
        size="md"
        title="Шторка снизу"
        description="Потяните за ручку вниз, чтобы закрыть"
        footer={<FillButton onClick={() => setOpenBottom(false)}>Закрыть</FillButton>}
      >
        <p style={drawerTextStyle}>
          Сверху по центру — «пилюля-хваталка». Скругляются только верхние углы,
          панель прижата к нижнему краю и ограничена 92dvh.
        </p>
      </Drawer>

      {/* --- Длинный скроллящийся список + прилипающий footer --- */}
      <Drawer
        open={openScroll}
        onClose={() => setOpenScroll(false)}
        side="right"
        size="md"
        title="Длинный список"
        description="Тело прокручивается, footer прилипает к низу"
        footer={
          <>
            <FillButton color="var(--nx-coral)" onClick={() => setOpenScroll(false)}>
              Отмена
            </FillButton>
            <FillButton
              color="var(--nx-mint)"
              onClick={() => {
                setOpenScroll(false);
                toast.success("Сохранено");
              }}
            >
              Сохранить
            </FillButton>
          </>
        }
      >
        <div style={{ display: "grid", gap: 10 }}>
          {Array.from({ length: 40 }, (_, i) => (
            <div key={i} style={drawerListItemStyle}>
              Элемент {i + 1} — прокрутите список и попробуйте свайпнуть за шапку
            </div>
          ))}
        </div>
      </Drawer>

      {/* --- Форма внутри шторки: порталы поверх панели --- */}
      <Drawer
        open={openForm}
        onClose={() => setOpenForm(false)}
        side="right"
        size="lg"
        title="Форма внутри шторки"
        description="Input, Select и Switch рендерятся порталами поверх"
        footer={
          <FillButton
            onClick={() => {
              setOpenForm(false);
              toast.success("Форма отправлена");
            }}
          >
            Отправить
          </FillButton>
        }
      >
        <div style={{ display: "grid", gap: 18 }}>
          <Input
            label="Имя"
            floatingLabel
            clearable
            placeholder="Как вас зовут?"
            value={formName}
            onChange={(e) => setFormName(e.target.value)}
          />
          <Select
            label="Язык"
            options={selectSimpleOptions}
            value={formLang}
            onChange={setFormLang}
            searchable
            clearable
            description="Раскройте список — меню появится поверх шторки."
          />
          <Switch
            checked={formNotify}
            onCheckedChange={setFormNotify}
            label="Уведомления"
            description="Проверяем работу вложенных контролов."
          />
        </div>
      </Drawer>
    </section>
  );
}

/* --- Панель живого редактирования темы --- */

interface ThemePanelProps {
  theme: NixaTheme;
  themeKey: ThemeKey;
  toastPosition: ToastPosition;
  onPreset: (key: ThemeKey) => void;
  onThemeChange: (patch: Partial<NixaTheme>) => void;
  onReset: () => void;
  onToastPosition: (position: ToastPosition) => void;
}

function ThemePanel({
  theme,
  themeKey,
  toastPosition,
  onPreset,
  onThemeChange,
  onReset,
  onToastPosition,
}: ThemePanelProps) {
  const { toast } = useToast();
  const radius = theme.radius ?? DEFAULT_RADIUS;
  const snippet = buildThemeSnippet(theme);

  // Черновик числового поля: пока поле в фокусе, показываем введённый текст
  // (чтобы печатать промежуточные «0.», «0.5»), вне фокуса — каноничное
  // значение из `theme.radius`, поэтому внешняя смена (слайдер/пресет/сброс)
  // отражается без синхронизирующего эффекта.
  const [radiusDraft, setRadiusDraft] = useState<string | null>(null);
  const radiusText = radiusDraft ?? String(radius);

  const handleRadiusText = (value: string) => {
    setRadiusDraft(value);
    const parsed = Number.parseFloat(value);
    if (!Number.isNaN(parsed)) onThemeChange({ radius: clamp01(parsed) });
  };

  const handleColor = (key: ColorTokenKey, value: string) => {
    const patch: Partial<NixaTheme> = {};
    patch[key] = value;
    onThemeChange(patch);
  };

  const handleCopy = async () => {
    try {
      if (!navigator.clipboard) throw new Error("Clipboard API unavailable");
      await navigator.clipboard.writeText(snippet);
      toast.success("Скопировано!");
    } catch {
      toast.error({
        title: "Не удалось скопировать",
        description: "Скопируйте сниппет вручную",
      });
    }
  };

  return (
    <div style={panelStyle}>
      {/* --- Пресеты темы --- */}
      <div style={fieldLabelStyle}>Пресеты темы</div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 24 }}>
        {(Object.keys(themePresets) as ThemeKey[]).map((key) => (
          <button
            key={key}
            type="button"
            data-active={themeKey === key}
            onClick={() => onPreset(key)}
            style={chipStyle(themeKey === key)}
          >
            {themePresets[key].label}
          </button>
        ))}
      </div>

      {/* --- Скругление --- */}
      <div style={fieldLabelStyle}>Скругление — theme.radius</div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          flexWrap: "wrap",
          marginBottom: 12,
        }}
      >
        <input
          type="range"
          min={0}
          max={1}
          step={0.02}
          value={radius}
          onChange={(e) => onThemeChange({ radius: Number(e.target.value) })}
          aria-label="Коэффициент скругления"
          style={{ flex: "1 1 220px", accentColor: "var(--nx-accent)", cursor: "pointer" }}
        />
        <input
          type="text"
          inputMode="decimal"
          value={radiusText}
          onChange={(e) => handleRadiusText(e.target.value)}
          onBlur={() => setRadiusDraft(null)}
          aria-label="Точное значение radius"
          style={{ ...inputStyle, width: 76, textAlign: "center" }}
        />
      </div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 24 }}>
        {radiusQuickValues.map((value) => (
          <button
            key={value}
            type="button"
            data-active={radius === value}
            onClick={() => onThemeChange({ radius: value })}
            style={{ ...chipStyle(radius === value), minWidth: 56 }}
          >
            {value}
          </button>
        ))}
      </div>

      {/* --- Цветовые токены --- */}
      <div style={fieldLabelStyle}>Цветовые токены</div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(210px, 1fr))",
          gap: 12,
          marginBottom: 24,
        }}
      >
        {colorTokenFields.map(({ key, label }) => {
          const value = theme[key] ?? "";
          return (
            <div key={key} style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <input
                type="color"
                value={toHexColor(value)}
                onChange={(e) => handleColor(key, e.target.value)}
                aria-label={`${label} — выбор цвета`}
                style={{
                  flex: "none",
                  width: 40,
                  height: 34,
                  padding: 0,
                  border: "1px solid var(--nx-border)",
                  borderRadius: "var(--nx-r-sm)",
                  background: "transparent",
                  cursor: "pointer",
                }}
              />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    fontSize: 11,
                    fontWeight: 600,
                    color: "var(--nx-fg-subtle)",
                    marginBottom: 3,
                  }}
                >
                  {label}
                </div>
                <input
                  type="text"
                  value={value}
                  spellCheck={false}
                  onChange={(e) => handleColor(key, e.target.value)}
                  aria-label={`${label} — hex`}
                  style={{ ...inputStyle, width: "100%" }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* --- Позиция уведомлений --- */}
      <div style={fieldLabelStyle}>Позиция уведомлений — toastPosition</div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 24 }}>
        {toastPositions.map((position) => (
          <button
            key={position}
            type="button"
            data-active={toastPosition === position}
            onClick={() => onToastPosition(position)}
            style={chipStyle(toastPosition === position)}
          >
            {position}
          </button>
        ))}
      </div>

      {/* --- Сброс и сниппет --- */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          flexWrap: "wrap",
          marginBottom: 12,
        }}
      >
        <div style={{ ...fieldLabelStyle, marginBottom: 0 }}>Сниппет NixaProvider</div>
        <div style={{ display: "flex", gap: 8 }}>
          <button type="button" onClick={onReset} style={chipStyle(false)}>
            Сбросить к пресету
          </button>
          <button
            type="button"
            onClick={handleCopy}
            style={{
              ...chipStyle(true),
              background: "var(--nx-accent)",
              color: "var(--nx-accent-fg)",
              borderColor: "var(--nx-accent)",
            }}
          >
            Скопировать
          </button>
        </div>
      </div>
      <pre style={codeStyle}>
        <code>{snippet}</code>
      </pre>
    </div>
  );
}

export function App() {
  const [classicActive, setClassicActive] = useState("overview");
  const [dockActive, setDockActive] = useState("home");
  const [themeKey, setThemeKey] = useState<ThemeKey>("dark");
  const [theme, setTheme] = useState<NixaTheme>(() => ({
    ...themePresets.dark.theme,
    radius: DEFAULT_RADIUS,
  }));
  const [toastPosition, setToastPosition] = useState<ToastPosition>("top-center");

  // Состояния для прогона всех вариантов компонента.
  const [vBase, setVBase] = useState("a");
  const [vScroll, setVScroll] = useState("a");
  const [vScrollNoDiv, setVScrollNoDiv] = useState("a");
  const [vDivNoScroll, setVDivNoScroll] = useState("a");
  const [vIconLabel, setVIconLabel] = useState("home");
  const [vIcons, setVIcons] = useState("home");
  const [vDisabled, setVDisabled] = useState("a");
  const [vSingle, setVSingle] = useState("only");
  const [vNoHaptic, setVNoHaptic] = useState("a");
  const [vCustomCls, setVCustomCls] = useState("a");
  const [vCustomCn, setVCustomCn] = useState("a");
  const [vNode, setVNode] = useState("inbox");
  const [vBigIcon, setVBigIcon] = useState("home");

  // Выбор пресета меняет палитру, сохраняя текущий коэффициент скругления.
  const handlePreset = (key: ThemeKey) => {
    setThemeKey(key);
    setTheme((prev) => ({
      ...themePresets[key].theme,
      radius: prev.radius ?? DEFAULT_RADIUS,
    }));
  };

  const handleThemeChange = (patch: Partial<NixaTheme>) => {
    setTheme((prev) => ({ ...prev, ...patch }));
  };

  // Сброс к выбранному пресету с дефолтной геометрией.
  const handleReset = () => {
    setTheme({ ...themePresets[themeKey].theme, radius: DEFAULT_RADIUS });
  };

  return (
    <NixaProvider theme={theme} toastPosition={toastPosition}>
      <div style={{ padding: 48, maxWidth: 860, margin: "0 auto", overflowX: "clip" }}>
        <h1 style={{ fontSize: 28, fontWeight: 700, marginBottom: 8 }}>
          @nixadevelopment/ui
        </h1>
        <p style={{ color: "var(--nx-fg-muted)", marginBottom: 32 }}>
          Песочница компонентов и анимаций
        </p>

        <section style={{ marginBottom: 40 }}>
          <h2 style={{ fontSize: 14, textTransform: "uppercase", letterSpacing: 1, color: "var(--nx-fg-subtle)", marginBottom: 16 }}>
            Тема — NixaProvider.theme
          </h2>
          <p style={{ color: "var(--nx-fg-muted)", fontSize: 13, marginBottom: 16 }}>
            Живой редактор пишет базовые токены (<code>--nx-bg</code>,{" "}
            <code>--nx-surface</code>, <code>--nx-fg</code>,{" "}
            <code>--nx-accent</code>, <code>--nx-accent-fg</code>,{" "}
            <code>--nx-border</code>) и <code>--nx-radius-k</code> в{" "}
            <code>document.documentElement</code>. Производные токены считаются
            от них через <code>color-mix()</code>, поэтому контраст{" "}
            <strong>Toast</strong>, <strong>CloseButton</strong>,{" "}
            <strong>CapsuleTabs</strong> и <strong>FillButton</strong> сохраняется
            на любой теме. Тяните ползунок скругления и перекрашивайте токены —
            все компоненты ниже обновляются в реальном времени.
          </p>
          <ThemePanel
            theme={theme}
            themeKey={themeKey}
            toastPosition={toastPosition}
            onPreset={handlePreset}
            onThemeChange={handleThemeChange}
            onReset={handleReset}
            onToastPosition={setToastPosition}
          />
        </section>

        <section style={{ marginBottom: 40 }}>
          <h2 style={{ fontSize: 14, textTransform: "uppercase", letterSpacing: 1, color: "var(--nx-fg-subtle)", marginBottom: 16 }}>
            Палитра токенов
          </h2>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            {swatches.map((s) => (
              <div
                key={s.name}
                style={{
                  background: "var(--nx-surface)",
                  border: "1px solid var(--nx-border)",
                  borderRadius: "var(--nx-r-md)",
                  padding: 12,
                  width: 96,
                }}
              >
                <div
                  style={{
                    height: 36,
                    borderRadius: "var(--nx-r-sm)",
                    background: `var(${s.varName})`,
                    marginBottom: 8,
                  }}
                />
                <div style={{ fontSize: 13, fontWeight: 600 }}>{s.name}</div>
              </div>
            ))}
          </div>
        </section>

        <section style={{ marginBottom: 40 }}>
          <h2 style={{ fontSize: 14, textTransform: "uppercase", letterSpacing: 1, color: "var(--nx-fg-subtle)", marginBottom: 16 }}>
            FillButton — радиальная заливка
          </h2>
          <p style={{ color: "var(--nx-fg-muted)", fontSize: 13, marginBottom: 16 }}>
            Наведите курсор: заливка раскрывается из центра. Цвет задаётся токеном
            или шорткатом <code>color</code>.
          </p>

          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
            <FillButton>Бренд-акцент</FillButton>
            <FillButton color="rgb(193, 163, 98)">Золото</FillButton>
            <FillButton color="var(--nx-cyan)">Циан</FillButton>
            <FillButton color="var(--nx-mint)">Мята</FillButton>
            <FillButton color="var(--nx-coral)">Коралл</FillButton>
          </div>

          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center", marginTop: 16 }}>
            <FillButton size="sm">Small</FillButton>
            <FillButton size="md">Medium</FillButton>
            <FillButton size="lg">Large</FillButton>
          </div>

          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center", marginTop: 16 }}>
            <FillButton disabled>Disabled</FillButton>
            <FillButton color="rgb(193, 163, 98)" disabled>
              Золото (disabled)
            </FillButton>
            <FillButton color="var(--nx-cyan)" size="lg">
              Длинный текст целиком перекрывается заливкой
            </FillButton>
          </div>

          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center", marginTop: 16 }}>
            <FillButton glow={false}>Без свечения (glow=false)</FillButton>
            <FillButton color="var(--nx-cyan)" glow={{ blur: 24, opacity: 0.45 }}>
              glow: объект (blur 24)
            </FillButton>
            <FillButton
              color="rgb(193, 163, 98)"
              glow="0 0 18px 2px rgba(193, 163, 98, 0.5)"
            >
              glow: кастомная строка
            </FillButton>
          </div>
        </section>

        <ToastDemo />

        <SwitchDemo />

        <EyeDemo />

        <InputDemo />

        <SelectDemo />

        <DrawerDemo />

        <section style={{ marginBottom: 40 }}>
          <h2 style={{ fontSize: 14, textTransform: "uppercase", letterSpacing: 1, color: "var(--nx-fg-subtle)", marginBottom: 16 }}>
            XIcon и CloseButton
          </h2>
          <p style={{ color: "var(--nx-fg-muted)", fontSize: 13, marginBottom: 16 }}>
            Наведите курсор: иконка прорисовывается, кнопка реагирует на всю область.
          </p>
          <div style={{ display: "flex", alignItems: "center", gap: 20, flexWrap: "wrap" }}>
            <XIcon size={18} />
            <XIcon size={24} />
            <XIcon size={32} duration={0.6} />
            <span style={{ width: 1, height: 28, background: "var(--nx-border)" }} />
            <CloseButton size="sm" aria-label="Закрыть (sm)" />
            <CloseButton size="md" aria-label="Закрыть (md)" />
            <CloseButton size="lg" aria-label="Закрыть (lg)" />
            <CloseButton size={44} iconSize={20} aria-label="Закрыть (44px)" />
            <CloseButton size="md" isAnimated={false} aria-label="Закрыть без анимации" />
          </div>
        </section>

        <section style={{ marginBottom: 40 }}>
          <h2 style={{ fontSize: 14, textTransform: "uppercase", letterSpacing: 1, color: "var(--nx-fg-subtle)", marginBottom: 16 }}>
            CapsuleTabs — скроллящиеся табы с текстом
          </h2>
          <CapsuleTabs
            items={classicTabs}
            activeId={classicActive}
            onChange={(id) => setClassicActive(id)}
            scrollable
            dividers
            aria-label="Разделы проекта"
          />
          <p style={{ color: "var(--nx-fg-muted)", fontSize: 13, marginTop: 12 }}>
            Активно: <strong style={{ color: "var(--nx-fg)" }}>{classicActive}</strong>
          </p>
        </section>

        <section>
          <h2 style={{ fontSize: 14, textTransform: "uppercase", letterSpacing: 1, color: "var(--nx-fg-subtle)", marginBottom: 16 }}>
            CapsuleTabs — компактный Dockbar с иконками
          </h2>
          <div style={{ display: "flex", justifyContent: "center" }}>
            <CapsuleTabs
              items={dockTabs}
              activeId={dockActive}
              onChange={(id) => setDockActive(id)}
              iconSize={22}
              aria-label="Основная навигация"
              classNames={{
                wrapper:
                  "nx:inline-block nx:w-auto nx:rounded-full nx:p-2 nx:bg-[var(--nx-surface-elevated)] nx:border-[color:var(--nx-border)] nx:backdrop-blur-xl nx:shadow-2xl",
                indicator: "nx:rounded-full nx:bg-[var(--nx-accent)]",
                item:
                  "nx:h-11 nx:px-4 nx:rounded-full nx:text-[color:var(--nx-fg-muted)] nx:data-[active=true]:text-[color:var(--nx-accent-fg)]",
              }}
            />
          </div>
          <p style={{ color: "var(--nx-fg-muted)", fontSize: 13, marginTop: 12, textAlign: "center" }}>
            Активно: <strong style={{ color: "var(--nx-fg)" }}>{dockActive}</strong>
          </p>
        </section>

        <section>
          <h2 style={{ fontSize: 14, textTransform: "uppercase", letterSpacing: 1, color: "var(--nx-fg-subtle)", marginBottom: 16 }}>
            CapsuleTabs — прогон всех вариантов
          </h2>

          {/* 1. Базовый: не скроллится, без разделителей */}
          <p style={{ color: "var(--nx-fg-muted)", fontSize: 13, marginBottom: 8 }}>
            1. Базовый (scrollable=false, dividers=false)
          </p>
          <CapsuleTabs
            items={shortTabs}
            activeId={vBase}
            onChange={(id) => setVBase(id)}
            aria-label="Базовый"
          />

          {/* 2. Скроллящийся + разделители */}
          <p style={{ color: "var(--nx-fg-muted)", fontSize: 13, marginTop: 24, marginBottom: 8 }}>
            2. Скроллящийся + разделители (scrollable, dividers)
          </p>
          <CapsuleTabs
            items={manyTabs}
            activeId={vScroll}
            onChange={(id) => setVScroll(id)}
            scrollable
            dividers
            aria-label="Скролл + разделители"
          />

          {/* 3. Скроллящийся без разделителей */}
          <p style={{ color: "var(--nx-fg-muted)", fontSize: 13, marginTop: 24, marginBottom: 8 }}>
            3. Скроллящийся без разделителей (scrollable, dividers=false)
          </p>
          <CapsuleTabs
            items={manyTabs}
            activeId={vScrollNoDiv}
            onChange={(id) => setVScrollNoDiv(id)}
            scrollable
            aria-label="Скролл без разделителей"
          />

          {/* 4. Разделители без скролла */}
          <p style={{ color: "var(--nx-fg-muted)", fontSize: 13, marginTop: 24, marginBottom: 8 }}>
            4. Разделители без скролла (scrollable=false, dividers)
          </p>
          <CapsuleTabs
            items={shortTabs}
            activeId={vDivNoScroll}
            onChange={(id) => setVDivNoScroll(id)}
            dividers
            aria-label="Разделители без скролла"
          />

          {/* 5. Иконка + текст (скроллящийся) */}
          <p style={{ color: "var(--nx-fg-muted)", fontSize: 13, marginTop: 24, marginBottom: 8 }}>
            5. Иконка + текст (icon + label)
          </p>
          <CapsuleTabs
            items={iconLabelTabs}
            activeId={vIconLabel}
            onChange={(id) => setVIconLabel(id)}
            scrollable
            dividers
            aria-label="Иконка и текст"
          />

          {/* 6. Только иконки (не скроллится) */}
          <p style={{ color: "var(--nx-fg-muted)", fontSize: 13, marginTop: 24, marginBottom: 8 }}>
            6. Только иконки (icon without label)
          </p>
          <CapsuleTabs
            items={dockTabs}
            activeId={vIcons}
            onChange={(id) => setVIcons(id)}
            aria-label="Только иконки"
          />

          {/* 7. Большой iconSize */}
          <p style={{ color: "var(--nx-fg-muted)", fontSize: 13, marginTop: 24, marginBottom: 8 }}>
            7. Большой iconSize (iconSize=30)
          </p>
          <CapsuleTabs
            items={dockTabs}
            activeId={vBigIcon}
            onChange={(id) => setVBigIcon(id)}
            iconSize={30}
            aria-label="Большие иконки"
          />

          {/* 8. Отключённый таб */}
          <p style={{ color: "var(--nx-fg-muted)", fontSize: 13, marginTop: 24, marginBottom: 8 }}>
            8. Отключённый таб (disabled)
          </p>
          <CapsuleTabs
            items={disabledTabs}
            activeId={vDisabled}
            onChange={(id) => setVDisabled(id)}
            scrollable
            dividers
            aria-label="С отключённым табом"
          />

          {/* 9. Один элемент */}
          <p style={{ color: "var(--nx-fg-muted)", fontSize: 13, marginTop: 24, marginBottom: 8 }}>
            9. Один элемент
          </p>
          <CapsuleTabs
            items={singleTab}
            activeId={vSingle}
            onChange={(id) => setVSingle(id)}
            aria-label="Один элемент"
          />

          {/* 10. Пустой список */}
          <p style={{ color: "var(--nx-fg-muted)", fontSize: 13, marginTop: 24, marginBottom: 8 }}>
            10. Пустой список (items=[])
          </p>
          <CapsuleTabs items={[]} activeId="" aria-label="Пустой список" />

          {/* 11. haptic отключён */}
          <p style={{ color: "var(--nx-fg-muted)", fontSize: 13, marginTop: 24, marginBottom: 8 }}>
            11. haptic=false
          </p>
          <CapsuleTabs
            items={shortTabs}
            activeId={vNoHaptic}
            onChange={(id) => setVNoHaptic(id)}
            haptic={false}
            aria-label="Без хаптика"
          />

          {/* 12. ReactNode в label */}
          <p style={{ color: "var(--nx-fg-muted)", fontSize: 13, marginTop: 24, marginBottom: 8 }}>
            12. ReactNode в label (бейджи-счётчики)
          </p>
          <CapsuleTabs
            items={nodeLabelTabs}
            activeId={vNode}
            onChange={(id) => setVNode(id)}
            scrollable
            dividers
            aria-label="ReactNode label"
          />

          {/* 13. Кастомные classNames (перекраска пилюли) */}
          <p style={{ color: "var(--nx-fg-muted)", fontSize: 13, marginTop: 24, marginBottom: 8 }}>
            13. Кастомные classNames (indicator/wrapper/item)
          </p>
          <CapsuleTabs
            items={shortTabs}
            activeId={vCustomCn}
            onChange={(id) => setVCustomCn(id)}
            aria-label="Кастомные classNames"
            classNames={{
              wrapper: "nx:rounded-2xl nx:border-[color:var(--nx-mint)]/40",
              indicator: "nx:bg-[var(--nx-mint)] nx:rounded-xl",
              item: "nx:data-[active=true]:text-[var(--nx-bg)]",
            }}
          />

          {/* 14. Кастомный className-шорткат */}
          <p style={{ color: "var(--nx-fg-muted)", fontSize: 13, marginTop: 24, marginBottom: 8 }}>
            14. className-шорткат на корень (nx:max-w-sm)
          </p>
          <CapsuleTabs
            items={shortTabs}
            activeId={vCustomCls}
            onChange={(id) => setVCustomCls(id)}
            className="nx:max-w-sm nx:border-[color:var(--nx-coral)]/50"
            aria-label="Кастомный className"
          />

        </section>
      </div>
    </NixaProvider>
  );
}
