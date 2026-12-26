// Supabase returns PDFs as Blobs. React Native's built-in Blob lacks arrayBuffer().
export function pdfBytes(blob: Blob): Promise<ArrayBuffer> {
  if (typeof blob.arrayBuffer === 'function') return blob.arrayBuffer();

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (reader.result instanceof ArrayBuffer) resolve(reader.result);
      else reject(new Error('Expected binary PDF data'));
    };
    reader.onerror = () => reject(reader.error ?? new Error('Could not read PDF'));
    reader.onabort = () => reject(new Error('PDF read cancelled'));
    reader.readAsArrayBuffer(blob);
  });
}
