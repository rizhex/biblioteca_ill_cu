import { Outlet } from 'react-router-dom';

/** Contenedor centrado para páginas sin sidebar (portada, cuenta…). */
export function PageShell() {
  return (
    <main className="px-6 py-8">
      <div className="mx-auto max-w-6xl">
        <Outlet />
      </div>
    </main>
  );
}
