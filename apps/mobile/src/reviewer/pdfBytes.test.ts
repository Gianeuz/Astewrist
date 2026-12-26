import { afterEach, describe, expect, it, vi } from 'vitest';
import { pdfBytes } from './pdfBytes';

describe('lecture PDF bytes', () => {
  const bytes = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x00, 0xff]);
  const nativeBlob = { type: 'application/pdf', size: bytes.length } as Blob;

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('reads a standard Blob without FileReader', async () => {
    const blob = new Blob([bytes], { type: 'application/pdf' });
    expect(new Uint8Array(await pdfBytes(blob))).toEqual(bytes);
  });

  it('reads the original native Blob with FileReader when arrayBuffer is missing', async () => {
    vi.stubGlobal('FileReader', class {
      onload!: () => void;
      result = bytes.buffer;
      readAsArrayBuffer(blob: Blob) {
        expect(blob).toBe(nativeBlob);
        this.onload();
      }
    });
    expect(new Uint8Array(await pdfBytes(nativeBlob))).toEqual(bytes);
  });

  it('rejects a native read error before any PDF can be written', async () => {
    vi.stubGlobal('FileReader', class {
      onerror!: () => void;
      error = new Error('Read failed');
      readAsArrayBuffer() {
        this.onerror();
      }
    });
    await expect(pdfBytes(nativeBlob)).rejects.toThrow('Read failed');
  });
});
