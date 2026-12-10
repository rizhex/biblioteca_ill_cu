import { Link, useNavigate } from 'react-router-dom';
import { BookOpen, LogOut, Search as SearchIcon, User as UserIcon } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useAuthStore } from '@/stores/auth.store';
import { useLogout } from '@/features/auth/hooks';

export function Header() {
  const user = useAuthStore((s) => s.user);
  const logout = useLogout();
  const navigate = useNavigate();
  const [q, setQ] = useState('');

  function onSearch(e: FormEvent) {
    e.preventDefault();
    const term = q.trim();
    if (!term) return;
    navigate(`/search?q=${encodeURIComponent(term)}`);
  }

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-card/85 backdrop-blur">
      <div className="flex h-16 items-center gap-4 px-6">
        <Link to="/" className="flex items-center gap-2.5 transition-opacity hover:opacity-80">
          <div className="grid size-9 place-items-center rounded-lg bg-primary text-primary-foreground">
            <BookOpen size={18} />
          </div>
          <div className="hidden sm:block">
            <div className="text-base font-semibold tracking-tight">TLcu</div>
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
              Tesoro Lexicográfico
            </div>
          </div>
        </Link>

        <form onSubmit={onSearch} className="flex-1 max-w-xl">
          <div className="relative">
            <SearchIcon
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none"
            />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar lema (admite erratas)…"
              className="h-9 w-full rounded-md border border-border bg-muted/50 pl-9 pr-3 text-sm outline-none transition focus:border-ring focus:bg-card focus:ring-2 focus:ring-ring/20"
            />
          </div>
        </form>

        <div className="ml-auto flex items-center gap-2">
          {user ? (
            <>
              <Link
                to="/account"
                className="hidden md:flex items-center gap-2 rounded-md border border-border bg-card px-3 py-1.5 text-sm transition hover:bg-muted"
                title="Mi cuenta"
              >
                <UserIcon size={14} className="text-muted-foreground" />
                <span className="font-medium">{user.email}</span>
                <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-primary">
                  {user.role}
                </span>
              </Link>
              <button
                onClick={logout}
                className="grid size-9 place-items-center rounded-md border border-border bg-card text-muted-foreground transition hover:bg-muted hover:text-foreground"
                title="Cerrar sesión"
              >
                <LogOut size={16} />
              </button>
            </>
          ) : (
            <Link
              to="/login"
              className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:bg-primary/90"
            >
              Iniciar sesión
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
