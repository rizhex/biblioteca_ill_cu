import { Outlet } from 'react-router-dom';
import { DigecuSidebar } from './digecu-sidebar';

export function DigecuLayout() {
  return (
    <div className="flex min-h-[calc(100vh-4rem)]">
      <DigecuSidebar />
      <main className="flex-1 min-w-0 px-6 py-8">
        <div className="mx-auto max-w-6xl">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
