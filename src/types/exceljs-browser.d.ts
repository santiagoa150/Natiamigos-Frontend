/**
 * The browser build of exceljs (one self-contained file), typed like the package. Importing it keeps
 * the Node.js build and its dependencies out of the bundles.
 */
declare module 'exceljs/dist/exceljs.min.js' {
  import * as ExcelJS from 'exceljs';
  export = ExcelJS;
}
