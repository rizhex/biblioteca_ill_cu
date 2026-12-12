CREATE EXTENSION IF NOT EXISTS unaccent;

-- Paso 1: exacto dentro del mismo source (v1)
WITH r AS (
  SELECT DISTINCT ON (cr.id) cr.id AS ref_id, h.id AS hw_id
    FROM cross_references cr
    JOIN senses s ON s.id = cr.sense_id
    JOIN lexical_entries le ON le.id = s.entry_id
    JOIN lexical_entries le2 ON le2.source_id = le.source_id
    JOIN headwords h ON h.entry_id = le2.id
   WHERE cr.target_headword_id IS NULL
     AND lower(trim(h.display_form)) = lower(trim(cr.target_text))
   ORDER BY cr.id
) UPDATE cross_references SET target_headword_id = r.hw_id FROM r WHERE cross_references.id = r.ref_id;

-- Paso 2: unaccent dentro del mismo source
WITH r AS (
  SELECT DISTINCT ON (cr.id) cr.id AS ref_id, h.id AS hw_id
    FROM cross_references cr
    JOIN senses s ON s.id = cr.sense_id
    JOIN lexical_entries le ON le.id = s.entry_id
    JOIN lexical_entries le2 ON le2.source_id = le.source_id
    JOIN headwords h ON h.entry_id = le2.id
   WHERE cr.target_headword_id IS NULL
     AND unaccent(lower(trim(h.display_form))) = unaccent(lower(trim(cr.target_text)))
   ORDER BY cr.id
) UPDATE cross_references SET target_headword_id = r.hw_id FROM r WHERE cross_references.id = r.ref_id;

-- Paso 3: normalizar guiones y espacios, mismo source
WITH r AS (
  SELECT DISTINCT ON (cr.id) cr.id AS ref_id, h.id AS hw_id
    FROM cross_references cr
    JOIN senses s ON s.id = cr.sense_id
    JOIN lexical_entries le ON le.id = s.entry_id
    JOIN lexical_entries le2 ON le2.source_id = le.source_id
    JOIN headwords h ON h.entry_id = le2.id
   WHERE cr.target_headword_id IS NULL
     AND unaccent(lower(regexp_replace(trim(h.display_form), '[-\s]+', ' ', 'g')))
       = unaccent(lower(regexp_replace(trim(cr.target_text), '[-\s]+', ' ', 'g')))
   ORDER BY cr.id
) UPDATE cross_references SET target_headword_id = r.hw_id FROM r WHERE cross_references.id = r.ref_id;

-- Paso 4: expandir '~' con el headword del padre y resolver en mismo source
WITH expanded AS (
  SELECT cr.id AS ref_id,
         regexp_replace(cr.target_text, '~', h.display_form, 'g') AS expanded
    FROM cross_references cr
    JOIN senses s ON s.id = cr.sense_id
    JOIN lexical_entries le ON le.id = s.entry_id
    JOIN headwords h ON h.entry_id = le.id
   WHERE cr.target_headword_id IS NULL AND cr.target_text LIKE '%~%'
),
r AS (
  SELECT DISTINCT ON (e.ref_id) e.ref_id, h2.id AS hw_id
    FROM expanded e
    JOIN senses s2 ON s2.entry_id = (SELECT s.entry_id FROM senses s WHERE s.id = (
      SELECT cr.sense_id FROM cross_references cr WHERE cr.id = e.ref_id))
    JOIN lexical_entries le2 ON le2.source_id = (SELECT le.source_id FROM lexical_entries le
      JOIN senses s ON s.entry_id = le.id
      JOIN cross_references cr ON cr.sense_id = s.id WHERE cr.id = e.ref_id)
    JOIN headwords h2 ON h2.entry_id = le2.id
   WHERE unaccent(lower(trim(h2.display_form))) = unaccent(lower(trim(e.expanded)))
   ORDER BY e.ref_id
) UPDATE cross_references SET target_headword_id = r.hw_id FROM r WHERE cross_references.id = r.ref_id;

-- Paso 5: fallback cross-source (cualquier diccionario) con unaccent
WITH r AS (
  SELECT DISTINCT ON (cr.id) cr.id AS ref_id, h.id AS hw_id
    FROM cross_references cr
    JOIN headwords h ON unaccent(lower(trim(h.display_form))) = unaccent(lower(trim(cr.target_text)))
   WHERE cr.target_headword_id IS NULL
   ORDER BY cr.id, h.id
) UPDATE cross_references SET target_headword_id = r.hw_id FROM r WHERE cross_references.id = r.ref_id;

SELECT COUNT(*) FILTER (WHERE target_headword_id IS NULL) AS sin_resolver,
       COUNT(*) FILTER (WHERE target_headword_id IS NOT NULL) AS resueltas
  FROM cross_references;
