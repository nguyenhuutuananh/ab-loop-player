/** Dấu vân tay của file: SHA-256 của 1MB đầu + 1MB cuối + kích thước. */
export async function fingerprint(file: Blob): Promise<string> {
  const MB = 1024 * 1024
  const head = await file.slice(0, MB).arrayBuffer()
  const tail = file.size > 2 * MB ? await file.slice(file.size - MB).arrayBuffer() : new ArrayBuffer(0)
  const sizeBytes = new TextEncoder().encode(String(file.size))
  const all = new Uint8Array(head.byteLength + tail.byteLength + sizeBytes.byteLength)
  all.set(new Uint8Array(head), 0)
  all.set(new Uint8Array(tail), head.byteLength)
  all.set(sizeBytes, head.byteLength + tail.byteLength)
  const hash = await crypto.subtle.digest('SHA-256', all)
  return Array.from(new Uint8Array(hash).slice(0, 16), (b) => b.toString(16).padStart(2, '0')).join('')
}
