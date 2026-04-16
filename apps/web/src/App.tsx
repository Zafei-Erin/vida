import { CardsPage } from './pages/CardsPage';

export function App() {
  return (
    <div className="min-h-screen bg-neutral-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md h-[812px] bg-neutral-100 relative overflow-hidden rounded-3xl shadow-2xl">
        <CardsPage />
      </div>
    </div>
  );
}
