import { Outlet } from 'react-router-dom';
import { TesoroSidebar } from './tesoro-sidebar';
import { TesoroSearchBar } from './tesoro-search-bar';

/** Nivel 2: layout propio de la sección Tesoro (sidebar + búsqueda). */
export function TesoroLayout() {
  return (
    <div className="flex min-h-[calc(100vh-4rem)]">
      <TesoroSidebar />
      <main className="flex-1 min-w-0 px-6 py-8">
        <div className="mx-auto max-w-6xl space-y-8">
          <TesoroSearchBar />
          <Outlet />
        </div>
      </main>
    </div>
  );
}
