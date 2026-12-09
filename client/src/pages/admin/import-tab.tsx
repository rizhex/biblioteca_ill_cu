import { useState, type ChangeEvent, type DragEvent } from 'react';
import { FileUp, Loader2, UploadCloud } from 'lucide-react';
import { Card, Button } from '@/components/ui/primitives';
import { useImportXml } from '@/features/lexicon/hooks';
import { cn } from '@/lib/utils';

export function ImportTab() {
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const importMut = useImportXml();

  function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    const f = files[0];
    if (!/\.xml$/i.test(f.name)) return;
    setFile(f);
  }

  function onDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragging(false);
    handleFiles(e.dataTransfer.files);
  }

  function onPick(e: ChangeEvent<HTMLInputElement>) {
    handleFiles(e.target.files);
  }

  async function doImport() {
    if (!file) return;
    await importMut.mutateAsync(file);
    setFile(null);
  }

  return (
    <div className="space-y-6">
      <Card>
        <h2 className="font-serif text-xl font-semibold">Importar diccionario XDXF</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Si el archivo ya existe (mismo nombre), las entradas no editadas se
          actualizan y las editadas se respetan. Las nuevas se añaden.
        </p>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={cn(
            'mt-6 flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-12 transition',
            dragging ? 'border-primary bg-primary/5' : 'border-border bg-muted/30',
          )}
        >
          <UploadCloud size={32} className="text-muted-foreground" />
          <p className="text-sm text-muted-foreground">
            Arrastra un archivo <code className="rounded bg-card px-1">.xml</code> aquí
          </p>
          <label className="cursor-pointer text-sm font-medium text-primary hover:underline">
            o selecciona un archivo
            <input type="file" accept=".xml" className="hidden" onChange={onPick} />
          </label>
          {file && (
            <div className="mt-3 flex items-center gap-2 rounded-md bg-card px-3 py-1.5 text-sm">
              <FileUp size={14} />
              <span>{file.name}</span>
              <span className="text-xs text-muted-foreground">
                ({(file.size / 1024).toFixed(1)} KB)
              </span>
            </div>
          )}
        </div>

        <div className="mt-4 flex justify-end">
          <Button onClick={doImport} disabled={!file || importMut.isPending}>
            {importMut.isPending && <Loader2 size={16} className="animate-spin" />}
            {importMut.isPending ? 'Importando…' : 'Importar'}
          </Button>
        </div>
      </Card>

      {importMut.data && (
        <Card>
          <h3 className="font-semibold">Resultado</h3>
          <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <dt className="text-xs text-muted-foreground">Creadas</dt>
              <dd className="font-serif text-2xl font-semibold">{importMut.data.entriesCreated}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Actualizadas</dt>
              <dd className="font-serif text-2xl font-semibold">{importMut.data.entriesUpdated}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Respetadas</dt>
              <dd className="font-serif text-2xl font-semibold">{importMut.data.entriesSkipped}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Duración</dt>
              <dd className="font-serif text-2xl font-semibold">{importMut.data.durationMs}ms</dd>
            </div>
          </dl>
        </Card>
      )}
    </div>
  );
}
