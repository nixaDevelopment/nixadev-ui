import { Button } from './lib';

export function App() {
  return (
    <div style={{ padding: 40, display: 'flex', gap: 12 }}>
      <Button>Primary</Button>
      <Button variant="ghost">Ghost</Button>
    </div>
  );
}
