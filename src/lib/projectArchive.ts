import JSZip from 'jszip';

// File extension and browser MIME are not reliable indicators of an archive.
export async function validateProjectArchive(file: Pick<Blob, 'arrayBuffer'>): Promise<void> {
  try {
    await JSZip.loadAsync(await file.arrayBuffer(), { checkCRC32: true });
  } catch {
    throw new Error('Not a valid project: choose a file that works as a ZIP archive.');
  }
}
