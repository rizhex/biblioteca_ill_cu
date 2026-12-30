import { api } from '@/lib/api';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import {
  assignSourcePhoto,
  lexiconApi,
  lexiconVolumesApi,
  listSourcePhotos,
  removeSourcePhoto,
  uploadSourcePhoto,
  type CatalogsResponse,
} from './api';

export function useSources(volumeId?: string) {
  return useQuery({
    queryKey: ['lexicon', 'sources', volumeId ?? 'all'],
    queryFn: () => lexiconApi.listSources(volumeId),
  });
}

export function useVolumes() {
  return useQuery({
    queryKey: ['lexicon', 'volumes'],
    queryFn: lexiconVolumesApi.list,
  });
}

export function useVolume(idOrSlug: string | undefined) {
  return useQuery({
    queryKey: ['lexicon', 'volume', idOrSlug],
    queryFn: () => lexiconVolumesApi.get(idOrSlug!),
    enabled: !!idOrSlug,
  });
}

export function useVolumeSources(idOrSlug: string | undefined) {
  return useQuery({
    queryKey: ['lexicon', 'volume', idOrSlug, 'sources'],
    queryFn: () => lexiconVolumesApi.sources(idOrSlug!),
    enabled: !!idOrSlug,
  });
}

export function useSource(id: string | undefined) {
  return useQuery({
    queryKey: ['lexicon', 'source', id],
    queryFn: () => lexiconApi.getSource(id!),
    enabled: !!id,
  });
}

export function useEntries(
  sourceId: string | undefined,
  params: { page: number; limit: number; q?: string },
) {
  return useQuery({
    queryKey: ['lexicon', 'entries', sourceId, params],
    queryFn: () => lexiconApi.listEntries(sourceId!, params),
    enabled: !!sourceId,
    placeholderData: keepPreviousData,
  });
}

export function useEntry(id: string | undefined) {
  return useQuery({
    queryKey: ['lexicon', 'entry', id],
    queryFn: () => lexiconApi.getEntry(id!),
    enabled: !!id,
  });
}

export function useSearch(q: string, limit = 20, siglo?: string) {
  return useQuery({
    queryKey: ['lexicon', 'search', q, limit, siglo ?? null],
    queryFn: () => lexiconApi.search(q, limit, siglo),
    enabled: q.trim().length >= 2,
    placeholderData: keepPreviousData,
  });
}

export function useMyAssignments() {
  return useQuery({
    queryKey: ['lexicon', 'me', 'assignments'],
    queryFn: lexiconApi.myAssignments,
  });
}

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { lexiconMutations } from './api';

function errMsg(err: unknown, fallback: string): string {
  const m = (err as { message?: string })?.message;
  return m ?? fallback;
}

export function useImportXml() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ file, volumeId }: { file: File; volumeId?: string | null }) =>
      lexiconMutations.importXml(file, volumeId),
    onSuccess: (r) => {
      qc.invalidateQueries({ queryKey: ['lexicon', 'sources'] });
      qc.invalidateQueries({ queryKey: ['lexicon', 'volumes'] });
      toast.success(
        `Importado: ${r.entriesCreated} nuevas, ${r.entriesUpdated} actualizadas, ${r.entriesSkipped} respetadas`,
      );
    },
    onError: (e) => toast.error(errMsg(e, 'Error al importar XML')),
  });
}

export function useCreateVolume() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: Parameters<typeof lexiconMutations.createVolume>[0]) =>
      lexiconMutations.createVolume(dto),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['lexicon', 'volumes'] });
      toast.success('Volumen creado');
    },
    onError: (e) => toast.error(errMsg(e, 'Error al crear volumen')),
  });
}

export function useUpdateVolume() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: Parameters<typeof lexiconMutations.updateVolume>[1] }) =>
      lexiconMutations.updateVolume(id, dto),
    onSuccess: (_, v) => {
      qc.invalidateQueries({ queryKey: ['lexicon', 'volumes'] });
      qc.invalidateQueries({ queryKey: ['lexicon', 'volume', v.id] });
      toast.success('Volumen actualizado');
    },
    onError: (e) => toast.error(errMsg(e, 'Error al actualizar volumen')),
  });
}

export function useDeleteVolume() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => lexiconMutations.deleteVolume(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['lexicon', 'volumes'] });
      qc.invalidateQueries({ queryKey: ['lexicon', 'sources'] });
      toast.success('Volumen eliminado');
    },
    onError: (e) => toast.error(errMsg(e, 'Error al eliminar volumen')),
  });
}

export function useUpdateSource(sourceId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: Parameters<typeof lexiconMutations.updateSource>[1]) =>
      lexiconMutations.updateSource(sourceId, dto),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['lexicon', 'source', sourceId] });
      qc.invalidateQueries({ queryKey: ['lexicon', 'sources'] });
      qc.invalidateQueries({ queryKey: ['lexicon', 'volumes'] });
      toast.success('Diccionario actualizado');
    },
    onError: (e) => toast.error(errMsg(e, 'Error al actualizar')),
  });
}

export function useDeleteSource() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  return useMutation({
    mutationFn: lexiconMutations.deleteSource,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['lexicon', 'sources'] });
      qc.invalidateQueries({ queryKey: ['lexicon', 'volumes'] });
      toast.success('Diccionario eliminado');
      navigate('/tesoro/sources');
    },
    onError: (e) => toast.error(errMsg(e, 'Error al eliminar')),
  });
}

export function useAssignEditor() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ sourceId, userId }: { sourceId: string; userId: string }) =>
      lexiconMutations.assignEditor(sourceId, userId),
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ['lexicon', 'source', vars.sourceId] });
      qc.invalidateQueries({ queryKey: ['lexicon', 'sources'] });
      toast.success('Editor asignado');
    },
    onError: (e) => toast.error(errMsg(e, 'Error al asignar')),
  });
}

export function useUnassignEditor() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (sourceId: string) => lexiconMutations.unassignEditor(sourceId),
    onSuccess: (_, sourceId) => {
      qc.invalidateQueries({ queryKey: ['lexicon', 'source', sourceId] });
      qc.invalidateQueries({ queryKey: ['lexicon', 'sources'] });
      toast.success('Editor desasignado');
    },
    onError: (e) => toast.error(errMsg(e, 'Error al desasignar')),
  });
}

export function useExportSource() {
  return useMutation({
    mutationFn: (sourceId: string) => lexiconMutations.exportSource(sourceId),
    onSuccess: () => toast.success('Exportación lista'),
    onError: (e) => toast.error(errMsg(e, 'Error al exportar')),
  });
}

export function useCreateEntry(sourceId: string) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  return useMutation({
    mutationFn: (dto: Parameters<typeof lexiconMutations.createEntry>[1]) =>
      lexiconMutations.createEntry(sourceId, dto),
    onSuccess: (entry) => {
      qc.invalidateQueries({ queryKey: ['lexicon', 'entries', sourceId] });
      qc.invalidateQueries({ queryKey: ['lexicon', 'source', sourceId] });
      toast.success('Entrada creada');
      navigate(`/tesoro/entries/${entry.id}/edit`);
    },
    onError: (e) => toast.error(errMsg(e, 'Error al crear entrada')),
  });
}

export function useUpdateEntry(entryId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: Parameters<typeof lexiconMutations.updateEntry>[1]) =>
      lexiconMutations.updateEntry(entryId, dto),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['lexicon', 'entry', entryId] });
      toast.success('Entrada actualizada');
    },
    onError: (e) => toast.error(errMsg(e, 'Error al actualizar')),
  });
}

export function useDeleteEntry(entryId: string, sourceId: string) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  return useMutation({
    mutationFn: () => lexiconMutations.deleteEntry(entryId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['lexicon', 'entries', sourceId] });
      qc.invalidateQueries({ queryKey: ['lexicon', 'source', sourceId] });
      toast.success('Entrada eliminada');
      navigate(`/tesoro/sources/${sourceId}`);
    },
    onError: (e) => toast.error(errMsg(e, 'Error al eliminar')),
  });
}

export function useCreateHeadword(entryId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: Parameters<typeof lexiconMutations.createHeadword>[1]) =>
      lexiconMutations.createHeadword(entryId, dto),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['lexicon', 'entry', entryId] });
      toast.success('Lema añadido');
    },
    onError: (e) => toast.error(errMsg(e, 'Error al añadir lema')),
  });
}

export function useUpdateHeadword(entryId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: Parameters<typeof lexiconMutations.updateHeadword>[1] }) =>
      lexiconMutations.updateHeadword(id, dto),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['lexicon', 'entry', entryId] });
      toast.success('Lema actualizado');
    },
    onError: (e) => toast.error(errMsg(e, 'Error al actualizar lema')),
  });
}

export function useDeleteHeadword(entryId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (headwordId: string) => lexiconMutations.deleteHeadword(headwordId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['lexicon', 'entry', entryId] });
      toast.success('Lema eliminado');
    },
    onError: (e) => toast.error(errMsg(e, 'Error al eliminar lema')),
  });
}

export function useCreateSense(entryId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: Parameters<typeof lexiconMutations.createSense>[1]) =>
      lexiconMutations.createSense(entryId, dto),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['lexicon', 'entry', entryId] });
      toast.success('Acepción añadida');
    },
    onError: (e) => toast.error(errMsg(e, 'Error al añadir acepción')),
  });
}

export function useUpdateSense(entryId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: Parameters<typeof lexiconMutations.updateSense>[1] }) =>
      lexiconMutations.updateSense(id, dto),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['lexicon', 'entry', entryId] });
      toast.success('Acepción actualizada');
    },
    onError: (e) => toast.error(errMsg(e, 'Error al actualizar acepción')),
  });
}

export function useDeleteSense(entryId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (senseId: string) => lexiconMutations.deleteSense(senseId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['lexicon', 'entry', entryId] });
      toast.success('Acepción eliminada');
    },
    onError: (e) => toast.error(errMsg(e, 'Error al eliminar acepción')),
  });
}

export function useCreateCrossReference(entryId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ senseId, targetText }: { senseId: string; targetText: string }) =>
      lexiconMutations.createCrossReference(senseId, targetText),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['lexicon', 'entry', entryId] });
      toast.success('Referencia añadida');
    },
    onError: (e) => toast.error(errMsg(e, 'Error al añadir referencia')),
  });
}

export function useDeleteCrossReference(entryId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (refId: string) => lexiconMutations.deleteCrossReference(refId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['lexicon', 'entry', entryId] });
      toast.success('Referencia eliminada');
    },
    onError: (e) => toast.error(errMsg(e, 'Error al eliminar referencia')),
  });
}

// ---- catálogos ----
import { lexiconCatalogsApi } from './api';

export function useCatalogs() {
  return useQuery<CatalogsResponse>({
    queryKey: ['lexicon', 'catalogs'],
    queryFn: lexiconCatalogsApi.list,
    staleTime: 5 * 60_000,
  });
}

export function useCreateSemanticCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (code: string) => lexiconCatalogsApi.createSemantic(code),
    onSuccess: (created) => {
      qc.invalidateQueries({ queryKey: ['lexicon', 'catalogs'] });
      toast.success(`Categoría "${created.label}" añadida`);
    },
    onError: (e) =>
      toast.error((e as { message?: string }).message ?? 'Error al crear categoría'),
  });
}

export function useCreateGeographicUsage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (code: string) => lexiconCatalogsApi.createGeographic(code),
    onSuccess: (created) => {
      qc.invalidateQueries({ queryKey: ['lexicon', 'catalogs'] });
      toast.success(`Zona "${created.label}" añadida`);
    },
    onError: (e) =>
      toast.error((e as { message?: string }).message ?? 'Error al crear zona'),
  });
}


export function useMarks() {
  return useQuery({
    queryKey: ['lexicon', 'marks'],
    queryFn: lexiconApi.listMarks,
    staleTime: 30 * 60_000,
  });
}

export function useVolumeContents(idOrSlug: string | undefined, enabled = true) {
  return useQuery({
    queryKey: ['lexicon', 'volume', idOrSlug, 'contents'],
    queryFn: () => lexiconVolumesApi.contents(idOrSlug!),
    enabled: !!idOrSlug && enabled,
  });
}

export function useVolumeContentsAdmin(idOrSlug: string | undefined, enabled = true) {
  return useQuery({
    queryKey: ['lexicon', 'volume', idOrSlug, 'contents', 'admin'],
    queryFn: () => lexiconVolumesApi.contentsAdmin(idOrSlug!),
    enabled: !!idOrSlug && enabled,
  });
}

export function useUpdateVolumeContent(idOrSlug: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      contentId,
      patch,
    }: {
      contentId: string;
      patch: { title?: string | null; content?: string | null; visible?: boolean };
    }) => lexiconVolumesApi.updateContent(idOrSlug!, contentId, patch),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['lexicon', 'volume', idOrSlug, 'contents'] });
    },
  });
}

// ---- publicación ----
export function useSetPublished() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, isPublished }: { id: string; isPublished: boolean }) =>
      api(`/lexicon/sources/${id}/publish`, {
        method: 'PATCH',
        body: JSON.stringify({ isPublished }),
      }),
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ['lexicon', 'sources'] });
      qc.invalidateQueries({ queryKey: ['lexicon', 'source', vars.id] });
      toast.success(
        vars.isPublished
          ? 'Diccionario publicado (visible a invitados)'
          : 'Diccionario oculto (solo editores y admins)',
      );
    },
    onError: (e) =>
      toast.error((e as { message?: string }).message ?? 'Error al cambiar publicación'),
  });
}


// ---- Source photos (admin) ----

export function useSourcePhotos() {
  return useQuery({
    queryKey: ['lexicon', 'source-photos'],
    queryFn: () => listSourcePhotos().then((r) => r.files),
  });
}

export function useUploadSourcePhoto() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      sourceId, kind, file,
    }: { sourceId: string; kind: 'cover' | 'author'; file: File }) =>
      uploadSourcePhoto(sourceId, kind, file),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['lexicon'] });
    },
  });
}

export function useAssignSourcePhoto() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      sourceId, kind, filename,
    }: { sourceId: string; kind: 'cover' | 'author'; filename: string }) =>
      assignSourcePhoto(sourceId, kind, filename),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['lexicon'] });
    },
  });
}

export function useRemoveSourcePhoto() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ sourceId, kind }: { sourceId: string; kind: 'cover' | 'author' }) =>
      removeSourcePhoto(sourceId, kind),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['lexicon'] });
    },
  });
}
