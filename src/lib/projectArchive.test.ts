import { describe, it, expect } from 'vitest';
import { Blob, File } from 'node:buffer';
import JSZip from 'jszip';
import { validateProjectArchive } from './projectArchive';

describe('CMP project files', () => {
  it('accepts any filename when its contents are a valid ZIP', async () => {
    const zip = new JSZip();
    zip.file('project.json', '{}');
    const bytes = await zip.generateAsync({ type: 'uint8array' });
    for (const name of ['project.cmp', 'project.sb3', 'project.zip', 'project.txt', 'no-extension']) {
      await expect(validateProjectArchive(new File([bytes], name))).resolves.toBeUndefined();
    }
  });
  it('rejects a file that does not work as a ZIP even with a CMP extension', async () => {
    await expect(validateProjectArchive(new File(['not a zip'], 'project.cmp'))).rejects.toThrow('Not a valid project');
  });
  it('rejects a corrupt ZIP with truncated contents', async () => {
    const zip = new JSZip(); zip.file('project.json', '{}');
    const bytes = await zip.generateAsync({ type: 'uint8array' });
    await expect(validateProjectArchive(new Blob([bytes.slice(0, 20)]))).rejects.toThrow('Not a valid project');
  });
});
