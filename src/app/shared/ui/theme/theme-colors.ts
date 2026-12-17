/**
 * The theme colors (`--color-*` in src/styles.css) for the places the stylesheet does not reach:
 * the printable documents and the Excel files. Keep them in step with src/styles.css.
 */
export const THEME_COLORS = {
  primary50: '#effaf5',
  primary100: '#d8f3e6',
  primary600: '#1a7d5f',
  primary800: '#145140',
  accent50: '#fefaec',
  accent400: '#f4b52c',
  accent700: '#ad4f0f',
  secondary100: '#edf1ef',
  secondary200: '#dce3e0',
  secondary500: '#6b7a74',
  secondary700: '#414c48',
  secondary900: '#1b211f',
  white: '#ffffff',
} as const;

export type ThemeColor = keyof typeof THEME_COLORS;
