import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search as SearchIcon } from 'lucide-react';

export function TesoroSearchBar() {
  const navigate = useNavigate();
  const [q, setQ] = useState('');

  function onSearch(e: FormEvent) {
    e.preventDefault();
    const term = q.trim();
    if (!term) return;
    navigate(`/tesoro/search?q=${encodeURIComponent(term)}`);
  }

  return (
    <form onSubmit={onSearch} className="max-w-xl">
      <div className="relative">
        <SearchIcon
          size={16}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none"
        />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar lema en el Tesoro (admite erratas)…"
          className="h-9 w-full rounded-md border border-border bg-muted/50 pl-9 pr-3 text-sm outline-none transition focus:border-ring focus:bg-card focus:ring-2 focus:ring-ring/20"
        />
      </div>
    </form>
  );
}
