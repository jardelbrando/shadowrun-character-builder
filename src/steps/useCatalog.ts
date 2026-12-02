import { useEffect, useState } from 'react';
import type { CatalogEntry } from '../engine/catalog';
import { catalogOverlayReady, loadCatalogOverlay } from '../i18n/catalog';

let cached: CatalogEntry[] | null = null;

/** O catálogo fica em um arquivo à parte e só é baixado ao abrir a etapa de Recursos, junto com a tradução. */
export function useCatalog() {
  const [catalog, setCatalog] = useState(cached && catalogOverlayReady() ? cached : null);
  useEffect(() => {
    if (catalog) return;
    void Promise.all([import('../data/catalog.json'), loadCatalogOverlay()]).then(([module]) => {
      cached = module.default as CatalogEntry[];
      setCatalog(cached);
    });
  }, [catalog]);
  return catalog;
}
