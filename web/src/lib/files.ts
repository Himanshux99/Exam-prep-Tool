// Cloudinary's free plan caps raw uploads at 10 MB; the same limit applies to PDFs.
export const MAX_FILE_BYTES = 10 * 1024 * 1024

/** True unless the request declares a size within the limit (plus multipart framing). A missing size is refused. */
export function bodyTooLarge(contentLength: string | null) {
  return !(Number(contentLength ?? NaN) <= MAX_FILE_BYTES + 100_000)
}

export function checkFile(name: string, size: number): { kind: "pdf" | "pptx" } | { error: string } {
  const kind = /\.(pdf|pptx)$/i.exec(name)?.[1].toLowerCase() as "pdf" | "pptx" | undefined
  if (!kind) return { error: `${name}: only PDF and PPTX files are supported.` }
  if (size > MAX_FILE_BYTES) return { error: `${name}: file is over 10 MB.` }
  if (size === 0) return { error: `${name}: file is empty.` }
  return { kind }
}
