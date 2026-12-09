import { SetMetadata } from '@nestjs/common';

export type AssignedResource =
  | 'source'
  | 'entry'
  | 'sense'
  | 'headword'
  | 'crossReference';

export interface AssignedToMetadata {
  paramName: string;
  kind: AssignedResource;
}

export const ASSIGNED_TO_KEY = 'assignedTo';

/**
 * Marca un endpoint como accesible por admin o por el editor asignado
 * al diccionario al que pertenece el recurso identificado por `paramName`.
 *
 *   @AssignedTo('id')                          → el propio source
 *   @AssignedTo('entryId', 'entry')            → source vía lexical_entries
 *   @AssignedTo('senseId', 'sense')            → source vía senses→entries
 *   @AssignedTo('headwordId', 'headword')      → source vía headwords→entries
 *   @AssignedTo('refId', 'crossReference')     → source vía xrefs→senses→entries
 */
export const AssignedTo = (
  paramName: string,
  kind: AssignedResource = 'source',
) => SetMetadata(ASSIGNED_TO_KEY, { paramName, kind } satisfies AssignedToMetadata);
