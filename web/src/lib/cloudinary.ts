import "server-only"
import { v2 as cloudinary } from "cloudinary"

function client() {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  })
  return cloudinary
}

// PDFs go in as images so single pages can be rendered for the vision model. Assets are private.
export function upload(data: Buffer, publicId: string, kind: "pdf" | "pptx") {
  return new Promise<void>((resolve, reject) => {
    client()
      .uploader.upload_stream({ public_id: publicId, resource_type: kind === "pdf" ? "image" : "raw", type: "private" }, (error) =>
        error ? reject(new Error(error.message)) : resolve(),
      )
      .end(data)
  })
}

export async function pdfPageImage(publicId: string, page: number) {
  const url = client().url(publicId, {
    resource_type: "image",
    type: "private",
    sign_url: true,
    format: "jpg",
    transformation: [{ page, width: 1600, crop: "limit" }],
  })
  const res = await fetch(url, { signal: AbortSignal.timeout(30_000) })
  if (!res.ok) throw new Error(`Cloudinary page render failed (${res.status})`)
  return new Uint8Array(await res.arrayBuffer())
}
