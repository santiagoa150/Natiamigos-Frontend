/**
 * ModuleCatalogEntry is what the frontend knows about a module: where it lives and how it is called.
 */
export interface ModuleCatalogEntry {
  readonly route: string;
  readonly label: string;
}

/**
 * MODULE_CATALOG maps each module name returned by the API to its page. A module the API enables but
 * that is not listed here has no page yet, so it is left out of the navigation.
 * To add a module: create its page, its route (with `data: { module: '<NAME>' }`) and its entry here.
 */
export const MODULE_CATALOG: Readonly<Record<string, ModuleCatalogEntry>> = {
  NATILLERA: { route: '/natillera', label: $localize`:@@systemModule.natillera.label:Natillera` },
  CLIENTS: { route: '/clientes', label: $localize`:@@systemModule.clients.label:Clientes` },
  CONSOLIDATED: {
    route: '/consolidado',
    label: $localize`:@@systemModule.consolidated.label:Consolidado`,
  },
  SAVINGS: { route: '/mis-aportes', label: $localize`:@@systemModule.savings.label:Mis aportes` },
};
