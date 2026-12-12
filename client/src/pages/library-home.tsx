import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { sections } from '@/features/library/sections';

export function LibraryHomePage() {
  return (
    <div className="space-y-10 animate-fade-in">
      <section className="space-y-3 pt-4">
        <h1 className="font-serif text-4xl font-semibold tracking-tight md:text-5xl">
          Biblioteca Virtual
        </h1>
        <p className="max-w-2xl text-lg leading-relaxed text-muted-foreground">
          Elige una sección para comenzar.
        </p>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {sections.map((s) =>
          s.enabled ? (
            <Link
              key={s.id}
              to={s.to}
              className="group flex flex-col rounded-xl border border-border bg-card p-6 transition hover:border-primary/40 hover:shadow-md"
            >
              <div className="mb-4 grid size-11 place-items-center rounded-lg bg-primary/10 text-primary">
                <s.icon size={22} />
              </div>
              <div className="font-serif text-xl font-semibold group-hover:text-primary">
                {s.name}
              </div>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">
                {s.description}
              </p>
              <div className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-primary">
                Entrar
                <ArrowRight size={14} />
              </div>
            </Link>
          ) : (
            <div
              key={s.id}
              className="flex flex-col rounded-xl border border-dashed border-border bg-muted/30 p-6 opacity-70"
            >
              <div className="mb-4 grid size-11 place-items-center rounded-lg bg-muted text-muted-foreground">
                <s.icon size={22} />
              </div>
              <div className="font-serif text-xl font-semibold">{s.name}</div>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">
                {s.description}
              </p>
              <div className="mt-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Próximamente
              </div>
            </div>
          ),
        )}
      </section>
    </div>
  );
}
