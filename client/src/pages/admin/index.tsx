import { useState, type ReactNode } from 'react';
import { FileUp, Users, LibraryBig, Layers, Globe } from 'lucide-react';
import { ImportTab } from './import-tab';
import { UsersTab } from './users-tab';
import { SourcesTab } from './sources-tab';
import { VolumesTab } from './volumes-tab';
import { DigecuTab } from './digecu-tab';
import { cn } from '@/lib/utils';

type AdminTab = 'import' | 'users' | 'sources' | 'volumes' | 'digecu';

const ALL_TABS: Array<{ id: AdminTab; label: string; icon: typeof FileUp; render: () => ReactNode }> = [
  { id: 'import', label: 'Importar XML', icon: FileUp, render: () => <ImportTab /> },
  { id: 'users', label: 'Usuarios', icon: Users, render: () => <UsersTab /> },
  { id: 'sources', label: 'Diccionarios', icon: LibraryBig, render: () => <SourcesTab /> },
  { id: 'volumes', label: 'Volúmenes', icon: Layers, render: () => <VolumesTab /> },
  { id: 'digecu', label: 'DIGECU', icon: Globe, render: () => <DigecuTab /> },
];

interface AdminPageProps {
  allowedTabs: AdminTab[];
  defaultTab: AdminTab;
  title: string;
  description: string;
}

function AdminPage({ allowedTabs, defaultTab, title, description }: AdminPageProps) {
  const [tab, setTab] = useState<AdminTab>(defaultTab);
  const visibleTabs = ALL_TABS.filter((t) => allowedTabs.includes(t.id));
  const active = ALL_TABS.find((t) => t.id === tab) ?? ALL_TABS.find((t) => t.id === defaultTab)!;

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="font-serif text-3xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-1 text-muted-foreground">{description}</p>
      </div>

      {visibleTabs.length > 1 && (
        <div className="border-b border-border">
          <nav className="-mb-px flex gap-1">
            {visibleTabs.map((t) => (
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
      )}

      <div>{active.render()}</div>
    </div>
  );
}

export function LibraryAdminPage() {
  return (
    <AdminPage
      allowedTabs={['users']}
      defaultTab="users"
      title="Administración de la Biblioteca"
      description="Gestión de usuarios con acceso a la biblioteca."
    />
  );
}

export function TesoroAdminPage() {
  return (
    <AdminPage
      allowedTabs={['import', 'sources', 'volumes']}
      defaultTab="import"
      title="Administración del Tesoro"
      description="Importar diccionarios, gestionar fuentes y organizar volúmenes."
    />
  );
}

export function DigecuAdminPage() {
  return (
    <AdminPage
      allowedTabs={['digecu']}
      defaultTab="digecu"
      title="Administración del DIGECU"
      description="Controla la visibilidad pública del diccionario geolectal."
    />
  );
}
