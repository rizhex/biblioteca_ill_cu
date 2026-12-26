import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Layers, Map, Pencil, Save, Users, X } from 'lucide-react';
import { Button } from '@/components/ui/primitives';
import { useAuthStore } from '@/stores/auth.store';
import { listPaginas, updatePagina } from '@/features/atlas/api';
import type { PaginaHtml } from '@/features/atlas/types';
import { toast } from 'sonner';

const PAGE_ORDER = [
  'introduccion', 'generalidades', 'caracteristicas',
  'informantes', 'abreviaturas', 'acerca',
];

const PAGE_LABELS: Record<string, string> = {
  introduccion: 'Introducción',
  generalidades: 'Generalidades',
  caracteristicas: 'Características',
  informantes: 'Sobre los informantes',
  abreviaturas: 'Abreviaturas',
  acerca: 'Acerca de la obra',
};

const QUICK_SECTIONS = [
  { to: '/atlas/informantes', title: 'Informantes',
    description: 'Listado de informantes con datos personales, temas y respuestas.',
    icon: Users },
  { to: '/atlas/mapa', title: 'Mapa de localidades',
    description: 'Mapa del ALCu con las 87 localidades donde se realizaron las encuestas.',
    icon: Map },
  { to: '/atlas/mapas-linguisticos', title: 'Mapas lingüísticos',
    description: 'Variación léxica y sociolingüística por localidad y clase.',
    icon: Layers },
];

function labelFor(codigo: string): string {
  return PAGE_LABELS[codigo] ?? codigo;
}

export function AtlasHomePage() {
  const user = useAuthStore((s) => s.user);
  const canEdit = user?.role === 'admin' || user?.role === 'editor';

  const [paginas, setPaginas] = useState<PaginaHtml[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingCodigo, setEditingCodigo] = useState<string | null>(null);
  const [editingContent, setEditingContent] = useState('');
  const [editingError, setEditingError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    listPaginas()
      .then((r) => setPaginas(r ?? []))
      .catch((e) => setError(e?.message ?? 'Error cargando contenido'))
      .finally(() => setLoading(false));
  }, []);

  const sorted = [...paginas].sort((a, b) => {
    const ai = PAGE_ORDER.indexOf(a.codigo);
    const bi = PAGE_ORDER.indexOf(b.codigo);
    const av = ai === -1 ? 999 : ai;
    const bv = bi === -1 ? 999 : bi;
    if (av !== bv) return av - bv;
    return a.codigo.localeCompare(b.codigo);
  });

  const startEdit = (p: PaginaHtml) => {
    setEditingCodigo(p.codigo);
    setEditingContent(p.contenido ?? '');
    setEditingError(null);
  };
  const cancelEdit = () => {
    setEditingCodigo(null); setEditingContent(''); setEditingError(null);
  };
  const saveEdit = async () => {
    if (!editingCodigo) return;
    setSaving(true); setEditingError(null);
    try {
      const updated = await updatePagina(editingCodigo, { contenido: editingContent });
      setPaginas((prev) => prev.map((p) =>
        p.codigo === editingCodigo
          ? { ...p, contenido: updated.contenido, titulo: updated.titulo ?? p.titulo }
          : p));
      setEditingCodigo(null); setEditingContent('');
      toast.success('Contenido actualizado');
    } catch (e: any) {
      setEditingError(e?.message ?? 'Error guardando');
    } finally { setSaving(false); }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <div>
        <h1 className="font-serif text-4xl font-semibold tracking-tight">
          Atlas Lingüístico de Cuba
        </h1>
        <p className="mt-2 max-w-3xl text-base leading-relaxed text-muted-foreground">
          El Atlas Lingüístico de Cuba (ALCu) reúne las encuestas dialectológicas realizadas en
          toda la isla para estudiar la variación fonética, gramatical y léxica del español de Cuba.
          Consulta los informantes, el mapa de localidades y los mapas lingüísticos de cada pregunta
          del cuestionario.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {QUICK_SECTIONS.map((s) => (
          <Link key={s.to} to={s.to}
            className="group flex flex-col rounded-xl border border-border bg-card p-5 transition hover:border-primary/40 hover:shadow-md">
            <div className="mb-3 grid size-10 place-items-center rounded-lg bg-primary/10 text-primary">
              <s.icon size={20} />
            </div>
            <div className="font-serif text-lg font-semibold group-hover:text-primary">
              {s.title}
            </div>
            <p className="mt-1.5 flex-1 text-sm leading-relaxed text-muted-foreground">
              {s.description}
            </p>
            <div className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary">
              Entrar <ArrowRight size={13} />
            </div>
          </Link>
        ))}
      </div>

      {loading && <p className="text-sm text-muted-foreground">Cargando contenido…</p>}
      {error && <p className="text-sm text-red-600">{error}</p>}

      {!loading && sorted.map((p) => {
        const isEditing = editingCodigo === p.codigo;
        return (
          <section key={p.codigo} className="rounded-xl border border-border bg-card p-6">
            <div className="mb-4 flex items-center justify-between gap-4">
              <h2 className="font-serif text-2xl font-semibold tracking-tight">
                {p.titulo || labelFor(p.codigo)}
              </h2>
              {canEdit && !isEditing && (
                <Button variant="secondary" size="sm" onClick={() => startEdit(p)}>
                  <Pencil size={14} /> Editar
                </Button>
              )}
            </div>

            {isEditing ? (
              <div className="space-y-3">
                <textarea
                  value={editingContent}
                  onChange={(e) => setEditingContent(e.target.value)}
                  rows={12}
                  spellCheck={false}
                  className="w-full rounded-md border border-border bg-background p-3 font-mono text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
                />
                <p className="text-xs text-muted-foreground">
                  El contenido se guarda como HTML. Puedes usar etiquetas como{' '}
                  <code className="rounded bg-muted px-1">&lt;p&gt;</code>,{' '}
                  <code className="rounded bg-muted px-1">&lt;b&gt;</code>,{' '}
                  <code className="rounded bg-muted px-1">&lt;ul&gt;</code>,{' '}
                  <code className="rounded bg-muted px-1">&lt;table&gt;</code>, etc.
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
            ) : (
              <article
                className="prose prose-sm max-w-none [&_a]:text-primary [&_b]:font-semibold [&_div]:my-1.5"
                dangerouslySetInnerHTML={{ __html: p.contenido ?? '' }}
              />
            )}
          </section>
        );
      })}
    </div>
  );
}
