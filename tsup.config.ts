import { defineConfig } from 'tsup';

export default defineConfig({
  esbuildOptions(options) {
    // Использовать автоматический JSX-рантайм (react/jsx-runtime) вместо
    // глобального React.createElement, иначе в dist остаются ссылки на
    // неопределённый `React` и внешние проекты падают с
    // `ReferenceError: React is not defined`.
    options.jsx = 'automatic';
  },
});
