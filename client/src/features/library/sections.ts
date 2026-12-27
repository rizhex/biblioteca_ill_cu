import { LibraryBig, MapPin, BookOpen } from 'lucide-react';

export interface LibrarySection {
  id: string;
  name: string;
  description: string;
  /** Ruta base de la sección dentro de la SPA. */
  to: string;
  icon: typeof LibraryBig;
  /** Si es false se muestra como "Próximamente" y no es navegable. */
  enabled: boolean;
}

/**
 * Para añadir una sección nueva (p. ej. literatura):
 *  1. Añadir una entrada aquí.
 *  2. Crear src/features/<seccion>/ con su layout y routes.tsx.
 *  3. Registrar su ruta en src/router.tsx.
 */
export const sections: LibrarySection[] = [
  {
    id: 'tesoro',
    name: 'Tesoro Lexicográfico',
    description:
      'Diccionarios del español de Cuba: consulta, búsqueda tolerante a erratas, edición y exportación.',
    to: '/tesoro',
    icon: LibraryBig,
    enabled: true,
  },
  {
    id: 'digecu',
    name: 'DIGECU',
    description:
      'Diccionario Geolectal de Cuba: lemas, definiciones y distribución geográfica según el Atlas Lingüístico de Cuba.',
    to: '/digecu/inicio',
    icon: MapPin,
    enabled: true,
  },
  {
    id: 'atlas',
    name: 'Atlas Lingüístico',
    description:
      'Encuestas del Atlas Lingüístico de Cuba: informantes, respuestas y temas de fonética, gramática y léxico.',
    to: '/atlas',
    icon: BookOpen,
    enabled: true,
  },
];
