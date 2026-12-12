import { useState } from 'react';
import { FileUp, Users, LibraryBig, Layers } from 'lucide-react';
import { ImportTab } from './import-tab';
import { UsersTab } from './users-tab';
import { SourcesTab } from './sources-tab';
import { VolumesTab } from './volumes-tab';
import { cn } from '@/lib/utils';

type Tab = 'import' | 'users' | 'sources' | 'volumes';

const tabs: Array<{ id: Tab; label: string; icon: typeof FileUp }> = [
  { id: 'import', label: 'Importar XML', icon: FileUp },
  { id: 'users', label: 'Usuarios', icon: Users },
  { id: 'sources', label: 'Diccionarios', icon: LibraryBig },
  { id: 'volumes', label: 'Volúmenes', icon: Layers },
];

export function AdminPage() {
  const [tab, setTab] = useState<Tab>('import');

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="font-serif text-3xl font-semibold tracking-tight">Administración</h1>
        <p className="mt-1 text-muted-foreground">
          Importar diccionarios, gestionar usuarios y asignar editores.
        </p>
      </div>

      <div className="border-b border-border">
        <nav className="-mb-px flex gap-1">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={cn(
                'inline-flex items-center gap-1.5 border-b-2 px-4 py-2.5 text-sm font-medium transition',
                tab === t.id
                  ? 'border-primary text-primary'
                  : 'border-transparent text-muted-foreground hover:text-foreground',
              )}
            >
              <t.icon size={15} />
              {t.label}
            </button>
          ))}
        </nav>
      </div>

      <div>
        {tab === 'import' && <ImportTab />}
        {tab === 'users' && <UsersTab />}
        {tab === 'sources' && <SourcesTab />}
        {tab === 'volumes' && <VolumesTab />}
      </div>
    </div>
  );
}
