import { pdfPageImage } from "@/lib/cloudinary"
import { errorMessage, generateOutline, getKey, isAccountError, readPageImage } from "@/lib/llm"
import { MAX_VISION_PAGES } from "@/lib/llm/config"
import { loadPages } from "@/lib/pages"
import { getSession } from "@/lib/supabase/server"

export const maxDuration = 300

export async function POST(req: Request, { params }: RouteContext<"/api/sets/[id]/outline">) {
  const { id: setId } = await params
  const { db, user } = await getSession()
  if (!user) return new Response("Sign in first.", { status: 401 })
  const key = getKey(req)
  if (!key) return new Response("Add your OpenRouter API key first.", { status: 400 })

  const jobs = await db.from("documents").select("jobs(status)").eq("set_id", setId)
  const statuses = jobs.data?.flatMap((d) => [d.jobs].flat().map((j) => j?.status)) ?? []
  if (!statuses.length || statuses.some((s) => s !== "parsed" && s !== "failed")) return new Response("Files are still being read.", { status: 409 })

  const existing = await db.from("topics").select("id").eq("set_id", setId).limit(1)
  if (existing.data?.length) return Response.json({ ok: true })

  try {
    const pages = await loadPages(db, setId)
    let skipped = 0
    // shortcut: only PDF pages can be rendered; low-text PPTX slides keep their extracted text.
    for (const page of pages.filter((p) => p.kind === "pdf" && p.low_text && !p.vision_done).slice(0, MAX_VISION_PAGES)) {
      // vision only adds to the extracted text, so one bad page must not block the topic list
      let text: string
      try {
        const image = await pdfPageImage(page.cloudinary_id, page.number).catch((e: Error) => {
          console.error("page render failed:", page.id, e.message)
          throw e
        })
        text = await readPageImage({ key, db }, image)
      } catch (e) {
        if (isAccountError(e)) throw e
        console.error("vision skipped page:", page.id, errorMessage(e))
        skipped++
        continue
      }
      page.text = `${page.text}\n${text}`.trim()
      const { error } = await db.from("pages").update({ text: page.text, vision_done: true }).eq("id", page.id)
      if (error) throw new Error(error.message)
    }
    const readable = pages.filter((p) => p.text.trim())
    if (!readable.length) {
      const why = skipped ? " The page images could not be read either." : ""
      return new Response(`No readable text was found in these files.${why}`, { status: 422 })
    }
    const topics = await generateOutline({ key, db }, readable)
    if (!topics.length) return new Response("The model returned no topics. Try again.", { status: 502 })
    const { error } = await db.from("topics").insert(topics.map((t, position) => ({ ...t, position, set_id: setId })))
    // 23505: a parallel request already saved the topic list
    if (error && error.code !== "23505") throw new Error(error.message)
    return Response.json({ ok: true })
  } catch (e) {
    console.error("outline failed:", errorMessage(e))
    return new Response(errorMessage(e), { status: 502 })
  }
}
