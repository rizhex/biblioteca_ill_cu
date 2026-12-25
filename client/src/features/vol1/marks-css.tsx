import { useEffect, useState } from 'react';
import { listVol1Marcas, type Vol1Marca } from './api';

let cachedCss: string | null = null;
let cachedPromise: Promise<string> | null = null;

function buildCss(marcas: Vol1Marca[]): string {
  const rules: string[] = [];
  for (const m of marcas) {
    if (!m.styles || !m.styles.trim()) continue;
    if (!m.css_class) continue;
    const safe = m.css_class.replace(/"/g, '\\"');
    rules.push(`[data-mark="${safe}"] { ${m.styles} }`);
    // Variante con punto final: el legacy a veces guarda "tr." en vez de "tr"
    if (!m.css_class.endsWith('.')) {
      rules.push(`[data-mark="${safe}."] { ${m.styles} }`);
    }
  }
  return rules.join('\n');
}

export function useVol1MarksCss(): string {
  const [css, setCss] = useState(cachedCss ?? '');

  useEffect(() => {
    if (cachedCss !== null) { setCss(cachedCss); return; }
    if (!cachedPromise) {
      cachedPromise = listVol1Marcas().then((m) => {
        const built = buildCss(m);
        cachedCss = built;
        return built;
      });
    }
    let cancelled = false;
    cachedPromise.then((c) => { if (!cancelled) setCss(c); }).catch(() => {});
    return () => { cancelled = true; };
  }, []);

  return css;
}

export function Vol1MarksStyle() {
  const css = useVol1MarksCss();
  if (!css) return null;
  return <style dangerouslySetInnerHTML={{ __html: css }} />;
}
