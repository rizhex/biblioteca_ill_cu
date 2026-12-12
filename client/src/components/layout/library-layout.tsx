import { Outlet } from 'react-router-dom';
import { Header } from './header';

/** Nivel 1: header global de la biblioteca + lo que renderice cada sección. */
export function LibraryLayout() {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <Outlet />
    </div>
  );
}
