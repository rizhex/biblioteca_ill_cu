import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Pencil, Plus, Save, Search, X } from 'lucide-react';
import { Button } from '@/components/ui/primitives';
import { useAuthStore } from '@/stores/auth.store';
import { listDigecuPaginas, updateDigecuPagina, type DigecuPagina } from '@/features/digecu/api';
import { toast } from 'sonner';

const PAGE_ORDER = ['generalidades', 'caracteristicas', 'abreviaturas', 'acerca'];

const PAGE_LABELS: Record<string, string> = {
  generalidades: 'Generalidades',
  caracteristicas: 'Características',
  abreviaturas: 'Abreviaturas',
  acerca: 'Acerca de la obra',
};

function labelFor(codigo: string): string {
  return PAGE_LABELS[codigo] ?? codigo;
}

export function DigecuHomePage() {
  const user = useAuthStore((s) => s.user);
  const canEdit = user?.role === 'admin' || user?.role === 'editor';

  const [paginas, setPaginas] = useState<DigecuPagina[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingCodigo, setEditingCodigo] = useState<string | null>(null);
  const [editingTitulo, setEditingTitulo] = useState('');
  const [editingContent, setEditingContent] = useState('');
  const [editingError, setEditingError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    listDigecuPaginas()
      .then((r) => setPaginas(r ?? []))
      .catch((e) => setError(e?.message ?? 'Error cargando contenido'))
      .finally(() => setLoading(false));
  }, []);

  const sorted = [...paginas].sort((a, b) => {
    const ai = PAGE_ORDER.indexOf(a.codigo);
    const bi = PAGE_ORDER.indexOf(b.codigo);
    const av = ai === -1 ? 999 : ai;
    const bv = bi === -1 ? 999 : bi;
    return av - bv;
  });

  const startEdit = (p: DigecuPagina) => {
    setEditingCodigo(p.codigo);
    setEditingTitulo(p.titulo ?? '');
    setEditingContent(p.contenido ?? '');
    setEditingError(null);
  };
  const cancelEdit = () => {
    setEditingCodigo(null); setEditingContent(''); setEditingTitulo(''); setEditingError(null);
  };
  const saveEdit = async () => {
    if (!editingCodigo) return;
    setSaving(true); setEditingError(null);
    try {
      const updated = await updateDigecuPagina(editingCodigo, {
        contenido: editingContent,
        titulo: editingTitulo,
      });
      setPaginas((prev) => prev.map((p) =>
        p.codigo === editingCodigo
          ? { ...p, contenido: updated.contenido, titulo: updated.titulo }
          : p));
      setEditingCodigo(null); setEditingContent(''); setEditingTitulo('');
      toast.success('Contenido actualizado');
    } catch (e: any) {
      setEditingError(e?.message ?? 'Error guardando');
    } finally { setSaving(false); }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <div>
        <h1 className="font-serif text-4xl font-semibold tracking-tight">
          Diccionario Geolectal de Cuba
        </h1>
        <p className="mt-2 max-w-3xl text-base leading-relaxed text-muted-foreground">
          El DIGECU reúne el caudal léxico del Atlas Lingüístico de Cuba (ALCu) y lo organiza
          en forma de diccionario: lemas, definiciones, variantes, geosinónimos y su distribución
          geográfica en las localidades donde se realizaron las encuestas.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Link to="/digecu"
          className="group flex flex-col rounded-xl border border-border bg-card p-5 transition hover:border-primary/40 hover:shadow-md">
          <div className="mb-3 grid size-10 place-items-center rounded-lg bg-primary/10 text-primary">
            <Search size={20} />
          </div>
          <div className="font-serif text-lg font-semibold group-hover:text-primary">
            Buscar lemas
          </div>
          <p className="mt-1.5 flex-1 text-sm leading-relaxed text-muted-foreground">
            Consulta el catálogo: lemas, definiciones, geosinónimos, variantes, localidades.
          </p>
          <div className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary">
            Entrar <ArrowRight size={13} />
          </div>
        </Link>

        {canEdit && (
          <Link to="/digecu/new"
            className="group flex flex-col rounded-xl border border-border bg-card p-5 transition hover:border-primary/40 hover:shadow-md">
            <div className="mb-3 grid size-10 place-items-center rounded-lg bg-primary/10 text-primary">
              <Plus size={20} />
            </div>
            <div className="font-serif text-lg font-semibold group-hover:text-primary">
              Nuevo lema
            </div>
            <p className="mt-1.5 flex-1 text-sm leading-relaxed text-muted-foreground">
              Añade un nuevo lema al diccionario con sus definiciones y referencias.
            </p>
            <div className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary">
              Crear <ArrowRight size={13} />
            </div>
          </Link>
        )}
      </div>

      {loading && <p className="text-sm text-muted-foreground">Cargando contenido…</p>}
      {error && <p className="text-sm text-red-600">{error}</p>}

      {!loading && sorted.map((p) => {
        const isEditing = editingCodigo === p.codigo;
        return (
          <section key={p.codigo} className="rounded-xl border border-border bg-card p-6">
            {!isEditing && (
              <div className="mb-4 flex items-center justify-between gap-4">
                <h2 className="font-serif text-2xl font-semibold tracking-tight">
                  {p.titulo || labelFor(p.codigo)}
                </h2>
                {canEdit && (
                  <Button variant="secondary" size="sm" onClick={() => startEdit(p)}>
                    <Pencil size={14} /> Editar
                  </Button>
                )}
              </div>
            )}

            {isEditing ? (
              <div className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Título
                  </label>
                  <input
                    type="text"
                    value={editingTitulo}
                    onChange={(e) => setEditingTitulo(e.target.value)}
                    placeholder={labelFor(p.codigo)}
                    className="w-full rounded-md border border-border bg-background px-3 py-2 font-serif text-xl font-semibold tracking-tight outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
                  />
                  <p className="mt-1 text-xs text-muted-foreground">
                    Deja vacío para usar el título por defecto: "{labelFor(p.codigo)}"
                  </p>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Contenido (HTML)
                  </label>
                  <textarea
                    value={editingContent}
                    onChange={(e) => setEditingContent(e.target.value)}
                    rows={12}
                    spellCheck={false}
                    className="w-full rounded-md border border-border bg-background p-3 font-mono text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  El contenido se guarda como HTML. Puedes usar etiquetas como{' '}
                  <code className="rounded bg-muted px-1">&lt;p&gt;</code>,{' '}
                  <code className="rounded bg-muted px-1">&lt;b&gt;</code>,{' '}
                  <code className="rounded bg-muted px-1">&lt;ul&gt;</code>, etc.
                </p>
                {editingError && <p className="text-sm text-red-600">{editingError}</p>}
                <div className="flex gap-2">
                  <Button variant="secondary" size="sm" onClick={saveEdit} disabled={saving}>
                    <Save size={14} /> {saving ? 'Guardando…' : 'Guardar'}
                  </Button>
                  <Button variant="outline" size="sm" onClick={cancelEdit} disabled={saving}>
                    <X size={14} /> Cancelar
                  </Button>
                </div>
              </div>
            ) : (p.contenido ?? '').trim().length > 0 ? (
              <article
                className="prose prose-sm max-w-none [&_a]:text-primary [&_b]:font-semibold [&_div]:my-1.5"
                dangerouslySetInnerHTML={{ __html: p.contenido ?? '' }}
              />
            ) : (
              <p className="text-sm italic text-muted-foreground">
                Sin contenido.{canEdit && ' Haz clic en "Editar" para añadir.'}
              </p>
            )}
          </section>
        );
      })}
    </div>
  );
}
