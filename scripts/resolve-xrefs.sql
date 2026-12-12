-- Resolver target_headword_id para cross_references sin resolver.
-- Estrategia 1: mismo diccionario (source_id).
-- Es idempotente: solo toca filas con target_headword_id NULL.

WITH resolved AS (
  SELECT cr.id AS ref_id, h.id AS hw_id
    FROM cross_references cr
    JOIN senses s ON s.id = cr.sense_id
    JOIN lexical_entries le ON le.id = s.entry_id
    JOIN lexical_entries le2 ON le2.source_id = le.source_id
    JOIN headwords h ON h.entry_id = le2.id
   WHERE cr.target_headword_id IS NULL
     AND lower(trim(h.display_form)) = lower(trim(cr.target_text))
)
UPDATE cross_references
   SET target_headword_id = resolved.hw_id
  FROM resolved
 WHERE cross_references.id = resolved.ref_id;

-- Reporte de resultado
SELECT COUNT(*) FILTER (WHERE target_headword_id IS NULL) AS sin_resolver,
       COUNT(*) FILTER (WHERE target_headword_id IS NOT NULL) AS resueltas
  FROM cross_references;
