import { useEffect, useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { getLemaFicha, type LemaFicha, type DefinicionFicha } from '@/features/digecu/api';

export function DigecuLemaPage() {
  const { id } = useParams<{ id: string }>();
  const [ficha, setFicha] = useState<LemaFicha | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    setFicha(null); setError(null);
    getLemaFicha(id).then(setFicha).catch((e) => setError(e?.message ?? 'Error'));
  }, [id]);

  if (error) return <div className="text-sm text-red-600">{error}</div>;
  if (!ficha) return <div className="text-sm text-muted-foreground">Cargando…</div>;

  const L = ficha.lema;

  return (
    <div className="space-y-6">
      <Link to="/digecu" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft size={14} /> Volver a DIGECU
      </Link>

      <div>
        <h1 className="font-serif text-3xl font-semibold tracking-tight">
          {L.lema ?? '—'}{L.exclamacion ? ' !' : ''}
        </h1>
        <p className="mt-1 text-muted-foreground">
          {ficha.definiciones.length} definici{ficha.definiciones.length === 1 ? 'ón' : 'ones'}
        </p>
      </div>

      {ficha.definiciones.map((d) => <DefinicionCard key={d.id} d={d} />)}

      {ficha.compuestos.length > 0 && (
        <Section title="Compuestos">
          {ficha.compuestos.map((c) => c.compuesto).filter(Boolean).map((t, i) => <Chip key={i}>{t}</Chip>)}
        </Section>
      )}
      {ficha.variantes.length > 0 && (
        <Section title="Variantes">
          {ficha.variantes.map((v) => v.variantes_texto).filter(Boolean).map((t, i) => <Chip key={i}>{t}</Chip>)}
        </Section>
      )}
      {ficha.geosinonimos.length > 0 && (
        <Section title="Geosinónimos">
          {ficha.geosinonimos.map((g) => g.geosinonimo_texto).filter(Boolean).map((t, i) => <Chip key={i}>{t}</Chip>)}
        </Section>
      )}
      {ficha.unidades.length > 0 && (
        <Section title="Unidades fraseológicas">
          {ficha.unidades.map((u) => u.unidad).filter(Boolean).map((t, i) => <Chip key={i}>{t}</Chip>)}
        </Section>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">{title}</h2>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </section>
  );
}

function Chip({ children, title }: { children: ReactNode; title?: string }) {
  return (
    <span title={title} className="rounded-full border border-border bg-card px-2.5 py-0.5 text-xs">
      {children}
    </span>
  );
}

function DefinicionCard({ d }: { d: DefinicionFicha }) {
  return (
    <article className="space-y-3 rounded-lg border border-border bg-card p-4">
      <div className="flex flex-wrap items-baseline gap-2">
        <span className="text-xs font-semibold text-muted-foreground">#{d.id}</span>
        {d.marca && (
          <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[11px] font-semibold text-primary">
            {d.marca.marca}
          </span>
        )}
        {d.compuesto && (
          <span className="rounded bg-muted px-1.5 py-0.5 text-[11px]">compuesto: {d.compuesto.compuesto}</span>
        )}
        {d.unidad && (
          <span className="rounded bg-muted px-1.5 py-0.5 text-[11px]">unidad: {d.unidad.unidad}</span>
        )}
      </div>

      {d.definicion && <p className="text-base leading-relaxed">{d.definicion}</p>}

      {d.pregunta && (
        <div className="rounded bg-muted/40 p-2.5 text-sm">
          <div className="mb-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Pregunta de origen{d.pregunta.tema?.nombre ? ` · ${d.pregunta.tema.nombre}` : ''}
          </div>
          <p className="italic">{d.pregunta.pregunta}</p>
        </div>
      )}

      {d.geosinonimos.length > 0 && (
        <Section title="Geosinónimos">
          {d.geosinonimos.map((g) => <Chip key={g.id}>{g.texto}</Chip>)}
        </Section>
      )}
      {d.variantes.length > 0 && (
        <Section title="Variantes">
          {d.variantes.map((v) => <Chip key={v.id}>{v.texto}</Chip>)}
        </Section>
      )}
      {d.localidades.length > 0 && (
        <details className="text-sm">
          <summary className="cursor-pointer text-muted-foreground hover:text-foreground">
            {d.localidades.length} localidad{d.localidades.length === 1 ? '' : 'es'}
          </summary>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {d.localidades.map((l) => (
              <Chip key={l.id} title={[l.municipio, l.zona].filter(Boolean).join(' · ')}>
                {l.nombre ?? `#${l.id}`}
              </Chip>
            ))}
          </div>
        </details>
      )}
    </article>
  );
}
