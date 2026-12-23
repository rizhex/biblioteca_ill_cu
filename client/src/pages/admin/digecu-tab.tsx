import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Globe, Lock, ExternalLink, Loader2 } from 'lucide-react';
import { getDigecuVisibility, setDigecuVisibility } from '@/features/digecu/api';

export function DigecuTab() {
  const [isPublic, setIsPublic] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [okMessage, setOkMessage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getDigecuVisibility()
      .then((r) => { if (!cancelled) setIsPublic(r.isPublic); })
      .catch((e) => { if (!cancelled) setError(e?.message ?? 'Error al cargar'); });
    return () => { cancelled = true; };
  }, []);

  async function toggle(next: boolean) {
    setSaving(true); setError(null); setOkMessage(null);
    try {
      const r = await setDigecuVisibility(next);
      setIsPublic(r.isPublic);
      setOkMessage(r.isPublic ? 'DIGECU ahora es público.' : 'DIGECU ahora es privado.');
      setTimeout(() => setOkMessage(null), 3000);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Error al guardar';
      setError(msg);
    } finally {
      setSaving(false);
    }
  }

  if (isPublic === null && !error) {
    return <div className="text-sm text-muted-foreground">Cargando…</div>;
  }

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-border bg-card p-5">
        <div className="flex items-start gap-3">
          <div className={`grid size-10 place-items-center rounded-lg ${isPublic ? 'bg-green-100 text-green-700' : 'bg-muted text-muted-foreground'}`}>
            {isPublic ? <Globe size={20} /> : <Lock size={20} />}
          </div>
          <div className="flex-1">
            <h3 className="font-semibold">
              {isPublic ? 'DIGECU es público' : 'DIGECU es privado'}
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {isPublic
                ? 'Cualquiera puede ver el DIGECU sin iniciar sesión.'
                : 'Solo usuarios autenticados pueden ver el DIGECU.'}
            </p>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            onClick={() => toggle(!isPublic)}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:bg-primary/90 disabled:opacity-60"
          >
            {saving && <Loader2 size={14} className="animate-spin" />}
            {isPublic ? 'Hacer privado' : 'Hacer público'}
          </button>
          <Link
            to="/digecu"
            className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline"
          >
            Abrir DIGECU <ExternalLink size={12} />
          </Link>
        </div>

        {error && (
          <div className="mt-3 rounded-md bg-red-50 p-2.5 text-sm text-red-700">{error}</div>
        )}
        {okMessage && (
          <div className="mt-3 rounded-md bg-green-50 p-2.5 text-sm text-green-700">{okMessage}</div>
        )}
      </div>

      <p className="text-xs text-muted-foreground">
        El cambio surte efecto en hasta 5 segundos (cache del guard). Cuando está privado, los
        endpoints <code>/api/digecu/*</code> devuelven 401 a quien no tenga sesión. Cuando está
        público, solo las lecturas (GET/HEAD) quedan abiertas; las escrituras siguen requiriendo
        admin.
      </p>
    </div>
  );
}
