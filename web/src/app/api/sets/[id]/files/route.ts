import { upload } from "@/lib/cloudinary"
import { bodyTooLarge, checkFile } from "@/lib/files"
import { getSession } from "@/lib/supabase/server"

export async function POST(req: Request, { params }: RouteContext<"/api/sets/[id]/files">) {
  const { id: setId } = await params
  const { db, user } = await getSession()
  if (!user) return new Response("Sign in first.", { status: 401 })
  // refuse oversized bodies before buffering them
  if (bodyTooLarge(req.headers.get("content-length"))) return new Response("File is over 10 MB.", { status: 413 })
  const set = await db.from("study_sets").select("id").eq("id", setId).maybeSingle()
  if (!set.data) return new Response("Study set not found.", { status: 404 })

  const file = (await req.formData().catch(() => null))?.get("file")
  if (!(file instanceof File)) return new Response("No file.", { status: 400 })
  const checked = checkFile(file.name, file.size)
  if ("error" in checked) return new Response(checked.error, { status: 400 })
  const data = Buffer.from(await file.arrayBuffer())
  const magic = checked.kind === "pdf" ? "%PDF" : "PK"
  if (!data.subarray(0, magic.length).equals(Buffer.from(magic))) return new Response("The file content does not match its type.", { status: 400 })

  const documentId = crypto.randomUUID()
  const publicId = `exam-prep/${user.id}/${documentId}${checked.kind === "pptx" ? ".pptx" : ""}`
  try {
    await upload(data, publicId, checked.kind)
  } catch (e) {
    console.error("cloudinary upload failed:", (e as Error).message)
    return new Response("File storage rejected the upload.", { status: 502 })
  }
  const doc = await db.from("documents").insert({ id: documentId, set_id: setId, filename: file.name.slice(0, 200), kind: checked.kind, cloudinary_id: publicId })
  const job = doc.error ? doc : await db.from("jobs").insert({ document_id: documentId })
  if (job.error) {
    // a document without a job would block the set forever
    if (!doc.error) await db.from("documents").delete().eq("id", documentId)
    console.error("saving upload failed:", job.error.message)
    return new Response("Could not save the file.", { status: 500 })
  }
  return Response.json({ id: documentId })
}
