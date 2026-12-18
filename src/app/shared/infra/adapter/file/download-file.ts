/**
 * Makes the browser download a file. Call it from a user action (it needs a document).
 * @param document - The page's document.
 * @param blob - The file content.
 * @param fileName - The name the file is saved with.
 */
export function downloadFile(document: Document, blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Gives the browser time to start the download before the file is released.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
