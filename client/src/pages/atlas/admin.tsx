import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/primitives';
import { getAtlasVisibility, setAtlasVisibility } from '@/features/atlas/api';

export function AtlasAdminPage() {
  const [isPublic, setIsPublic] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    setError(null);
    getAtlasVisibility()
      .then((r) => setIsPublic(!!r.isPublic))
      .catch((e) => setError(e?.message ?? 'Error'))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const toggle = async () => {
    if (isPublic === null) return;
    setSaving(true);
    setError(null);
    try {
      const r = await setAtlasVisibility(!isPublic);
      setIsPublic(!!r.isPublic);
    } catch (e: any) {
      setError(e?.message ?? 'Error guardando');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <Link to="/atlas" className="text-sm text-muted-foreground hover:text-foreground">
          ← Atlas
        </Link>
        <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight">
          Administración del Atlas
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Controla la visibilidad pública de las encuestas del Atlas.
        </p>
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">Cargando…</p>
      ) : (
        <div className="rounded-xl border border-border bg-card p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <div
                className={
                  'grid size-10 place-items-center rounded-md ' +
                  (isPublic ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground')
                }
              >
                {isPublic ? <Eye size={18} /> : <EyeOff size={18} />}
              </div>
              <div>
                <div className="font-medium">
                  {isPublic ? 'Público' : 'Privado'}
                </div>
                <div className="mt-0.5 text-sm text-muted-foreground">
                  {isPublic
                    ? 'Cualquier visitante puede ver informantes, temas y respuestas sin iniciar sesión.'
                    : 'Solo usuarios con sesión activa pueden ver el contenido del Atlas.'}
                </div>
              </div>
            </div>
            <Button variant="secondary" size="sm" disabled={saving} onClick={toggle}>
              {saving
                ? 'Guardando…'
                : isPublic
                ? 'Hacer privado'
                : 'Hacer público'}
            </Button>
          </div>
          {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
        </div>
      )}

      <div className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">
        <p>
          Para editar informantes, respuestas y páginas estáticas, usa la ficha de cada
          informante (botón <span className="font-medium text-foreground">Editar</span> en la
          esquina superior derecha).
        </p>
      </div>
    </div>
  );
}
