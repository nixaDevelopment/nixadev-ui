import { useState } from "react";
import type { CSSProperties } from "react";
import { Button, CapsuleTabs, CloseButton, NixaProvider, useToast, XIcon } from "./lib";
import type { CapsuleTabItem } from "./lib";

const swatches = [
  { name: "Brand", varName: "--nx-accent" },
  { name: "Pink", varName: "--nx-pink" },
  { name: "Cyan", varName: "--nx-cyan" },
  { name: "Mint", varName: "--nx-mint" },
  { name: "Amber", varName: "--nx-amber" },
  { name: "Coral", varName: "--nx-coral" },
  { name: "Indigo", varName: "--nx-indigo" },
];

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
  background: "var(--nx-accent-soft)",
  color: "var(--nx-pink)",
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
        <Button onClick={() => toast("Нейтральное уведомление")}>default</Button>
        <Button
          onClick={() =>
            toast.success({ title: "Успех", description: "Изменения сохранены" })
          }
        >
          success
        </Button>
        <Button
          onClick={() =>
            toast.error({ title: "Ошибка", description: "Не удалось сохранить данные" })
          }
        >
          error
        </Button>
        <Button onClick={() => toast.info("Полезная подсказка")}>info</Button>
      </div>
    </section>
  );
}

export function App() {
  const [classicActive, setClassicActive] = useState("overview");
  const [dockActive, setDockActive] = useState("home");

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

  return (
    <NixaProvider
      toastPosition="top-center"
    >
      <div style={{ padding: 48, maxWidth: 860, margin: "0 auto" }}>
        <h1 style={{ fontSize: 28, fontWeight: 700, marginBottom: 8 }}>
          @nixadevelopment/ui
        </h1>
        <p style={{ color: "var(--nx-fg-muted)", marginBottom: 32 }}>
          Песочница компонентов и анимаций
        </p>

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
                  borderRadius: "var(--nx-radius)",
                  padding: 12,
                  width: 96,
                }}
              >
                <div
                  style={{
                    height: 36,
                    borderRadius: "var(--nx-radius-sm)",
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
            Кнопки (база)
          </h2>
          <div style={{ display: "flex", gap: 12 }}>
            <Button>Primary</Button>
            <Button variant="ghost">Ghost</Button>
          </div>
        </section>

        <ToastDemo />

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
                  "nx:inline-block nx:w-auto nx:rounded-full nx:p-2 nx:bg-white/10 nx:border-white/20 nx:backdrop-blur-xl nx:shadow-2xl",
                indicator: "nx:rounded-full nx:bg-white",
                item:
                  "nx:h-11 nx:px-4 nx:rounded-full nx:text-white/70 nx:data-[active=true]:text-[#643c9a]",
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
