BEGIN;

TRUNCATE vol1.definicion, vol1.lema CASCADE;

-- 1) TODAS las entries vol 1 (sin filtrar por parent_id)
INSERT INTO vol1.lema (source_id, texto, orden, legacy_entry_id)
SELECT e.source_id,
       COALESCE(
         (SELECT h.display_form FROM public.headwords h
          WHERE h.entry_id = e.id AND h.position = 0 LIMIT 1),
         e.external_id,
         '(sin lema)'
       ),
       e.sort_order,
       e.id
FROM public.lexical_entries e
JOIN public.dictionary_sources ds ON ds.id = e.source_id
WHERE ds.volume_id = '7965bc2a-f082-4ac8-bd7f-af8363d1db2d';

-- 2) Todas las definiciones (senses) vol 1
INSERT INTO vol1.definicion (lema_id, sense_number, definition_html, legacy_sense_id)
SELECT l.id, s.sense_number, s.definition_html, s.id
FROM public.senses s
JOIN public.lexical_entries e ON e.id = s.entry_id
JOIN public.dictionary_sources ds ON ds.id = e.source_id
JOIN vol1.lema l ON l.legacy_entry_id = e.id
WHERE ds.volume_id = '7965bc2a-f082-4ac8-bd7f-af8363d1db2d';

-- 3) Normalizar <marca class="X">…</marca> → <span class="mark-X">…</span>
UPDATE vol1.definicion
SET definition_html = regexp_replace(
      definition_html,
      '<marca class="([^"]+)"[^>]*>(.*?)</marca>',
      '<span class="mark-\1" data-mark="\1">\2</span>',
      'g'
    )
WHERE definition_html ILIKE '%<marca class=%';

-- 4) Normalizar <marca contenteditable="false">…</marca> (sin class) → cursiva
UPDATE vol1.definicion
SET definition_html = regexp_replace(
      regexp_replace(definition_html,
        '<marca contenteditable="false">',
        '<span class="mark-cursiva" data-mark="cursiva">', 'g'),
      '</marca>',
      '</span>', 'g')
WHERE definition_html ILIKE '%<marca contenteditable=%';

COMMIT;
