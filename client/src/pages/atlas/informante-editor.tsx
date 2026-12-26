import { useEffect, useState, type FormEvent } from 'react';
import { Button, Field } from '@/components/ui/primitives';
import { listDigecuProvincias, listDigecuLocalidades } from '@/features/digecu/api';
import type { Informante } from '@/features/atlas/types';

type AnyRec = Record<string, any>;

const inputCls =
  'h-9 w-full rounded-md border border-border bg-card px-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20';

function idOf(x: AnyRec): string {
  return String(x.id_localidad ?? x.idLocalidad ?? x.id_provincia ?? x.idProvincia ?? x.id ?? '');
}
function nombreOf(x: AnyRec): string {
  return String(x.nombre ?? x.name ?? '');
}

export function InformanteEditor({
  initial,
  onSave,
  onCancel,
}: {
  initial?: Partial<Informante>;
  onSave: (data: Partial<Informante>) => Promise<void>;
  onCancel: () => void;
}) {
  const [form, setForm] = useState<Partial<Informante>>(initial ?? {});
  const [provincias, setProvincias] = useState<AnyRec[]>([]);
  const [localidades, setLocalidades] = useState<AnyRec[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listDigecuProvincias()
      .then((rows) => setProvincias(Array.isArray(rows) ? rows : []))
      .catch(() => setProvincias([]));
  }, []);

  useEffect(() => {
    if (!form.provincia_idProvincia) {
      setLocalidades([]);
      return;
    }
    listDigecuLocalidades(form.provincia_idProvincia)
      .then((rows) => setLocalidades(Array.isArray(rows) ? rows : []))
      .catch(() => setLocalidades([]));
  }, [form.provincia_idProvincia]);

  const set = (key: keyof Informante) => (e: { target: { value: string } }) => {
    const v = e.target.value;
    setForm((f) => ({ ...f, [key]: v === '' ? null : v }));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await onSave(form);
    } catch (err: any) {
      setError(err?.message ?? 'Error guardando');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nombre" htmlFor="nombre">
          <input id="nombre" className={inputCls} value={form.nombre ?? ''} onChange={set('nombre')} />
        </Field>
        <Field label="Edad" htmlFor="edad">
          <input id="edad" type="number" className={inputCls} value={form.edad ?? ''} onChange={set('edad')} />
        </Field>
        <Field label="Sexo" htmlFor="sexo">
          <select id="sexo" className={inputCls} value={form.sexo ?? ''} onChange={set('sexo')}>
            <option value="">—</option>
            <option value="F">F</option>
            <option value="M">M</option>
          </select>
        </Field>
        <Field label="Escolaridad" htmlFor="escolaridad">
          <input id="escolaridad" className={inputCls} value={form.escolaridad ?? ''} onChange={set('escolaridad')} />
        </Field>
        <Field label="Lengua que habla" htmlFor="lenguaHabla">
          <input id="lenguaHabla" className={inputCls} value={form.lenguaHabla ?? ''} onChange={set('lenguaHabla')} />
        </Field>
        <Field label="Entrevistador" htmlFor="entrevistador">
          <input id="entrevistador" className={inputCls} value={form.entrevistador ?? ''} onChange={set('entrevistador')} />
        </Field>
        <Field label="Fecha" htmlFor="fecha">
          <input id="fecha" className={inputCls} value={form.fecha ?? ''} onChange={set('fecha')} />
        </Field>
        <Field label="Grupo etario" htmlFor="grupoEtario">
          <input id="grupoEtario" className={inputCls} value={form.grupoEtario ?? ''} onChange={set('grupoEtario')} />
        </Field>
        <Field label="Provincia" htmlFor="provincia">
          <select
            id="provincia"
            className={inputCls}
            value={form.provincia_idProvincia ?? ''}
            onChange={(e) => setForm((f) => ({ ...f, provincia_idProvincia: e.target.value || null }))}
          >
            <option value="">—</option>
            {provincias.map((p) => (
              <option key={idOf(p)} value={idOf(p)}>
                {nombreOf(p)}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Localidad" htmlFor="localidad">
          <select
            id="localidad"
            className={inputCls}
            value={form.localidad_idLocalidad ?? ''}
            onChange={set('localidad_idLocalidad')}
            disabled={!form.provincia_idProvincia}
          >
            <option value="">—</option>
            {localidades.map((l) => (
              <option key={idOf(l)} value={idOf(l)}>
                {nombreOf(l)}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <details className="rounded-md border border-border bg-muted/20 p-3">
        <summary className="cursor-pointer text-sm font-medium">Ver todos los campos</summary>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          {(
            [
              ['consideracionesLenguaPais', 'Consideraciones lengua país'],
              ['consideracionesLenguaPaises', 'Consideraciones lengua países'],
              ['fechaNacimiento', 'Fecha nacimiento'],
              ['origenSocial', 'Origen social'],
              ['oriundez', 'Oriundez'],
              ['oriundezMadre', 'Oriundez madre'],
              ['oriundezPadre', 'Oriundez padre'],
              ['oriundezAbuela', 'Oriundez abuela'],
              ['oriundezAbuelo', 'Oriundez abuelo'],
              ['oriundezAbuelaM', 'Oriundez abuela M'],
              ['oriundezAbuelaP', 'Oriundez abuela P'],
              ['oriundezAbueloM', 'Oriundez abuelo M'],
              ['oriundezAbueloP', 'Oriundez abuelo P'],
              ['oriundezConyuge', 'Oriundez cónyuge'],
              ['profesion', 'Profesión'],
              ['viajes', 'Viajes'],
              ['nivelEscolaridad', 'Nivel escolaridad'],
              ['colorPiel', 'Color de piel'],
              ['extension', 'Extensión'],
              ['temasEntrevista', 'Temas de entrevista'],
              ['tiempoEntrevista', 'Tiempo de entrevista'],
              ['nombreLengua', 'Nombre de la lengua'],
              ['paisHablaMejor', 'País habla mejor'],
              ['paisHablaPeor', 'País habla peor'],
              ['regionHablaMejor', 'Región habla mejor'],
              ['regionHablaPeor', 'Región habla peor'],
            ] as Array<[keyof Informante, string]>
          ).map(([key, label]) => (
            <Field key={String(key)} label={label} htmlFor={String(key)}>
              <input
                id={String(key)}
                className={inputCls}
                value={(form as AnyRec)[key] ?? ''}
                onChange={set(key)}
              />
            </Field>
          ))}
        </div>
      </details>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="flex gap-2">
        <Button type="submit" disabled={saving}>
          {saving ? 'Guardando…' : 'Guardar'}
        </Button>
        <Button type="button" variant="secondary" onClick={onCancel} disabled={saving}>
          Cancelar
        </Button>
      </div>
    </form>
  );
}
