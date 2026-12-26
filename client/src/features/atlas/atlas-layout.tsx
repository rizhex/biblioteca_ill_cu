import { Outlet } from 'react-router-dom';
import { AtlasSidebar } from './atlas-sidebar';

export function AtlasLayout() {
  return (
    <div className="flex min-h-[calc(100vh-4rem)]">
      <AtlasSidebar />
      <main className="flex-1 min-w-0 px-6 py-8">
        <div className="mx-auto max-w-6xl">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
