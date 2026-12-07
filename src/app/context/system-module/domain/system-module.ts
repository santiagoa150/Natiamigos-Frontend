/**
 * SystemModule is a functional area of the application, as returned by the API.
 */
export interface SystemModule {
  /** Stable key in uppercase English, e.g. "NATILLERA". */
  readonly name: string;
  /** Kebab-case icon key, resolved against the shared icon registry. */
  readonly icon: string;
  readonly enabled: boolean;
  /** Whether it is the module the user lands on; the API marks exactly one. */
  readonly isDefault: boolean;
}

/**
 * NavigationItem is a module ready to be shown in the navigation.
 */
export interface NavigationItem {
  readonly name: string;
  readonly icon: string;
  readonly label: string;
  readonly route: string;
  readonly isDefault: boolean;
}
