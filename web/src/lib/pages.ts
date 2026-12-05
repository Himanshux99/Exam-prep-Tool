import "server-only"
import type { SupabaseClient } from "@supabase/supabase-js"

export type PageRow = {
  id: string
  filename: string
  kind: "pdf" | "pptx"
  cloudinary_id: string
  number: number
  text: string
  low_text: boolean
  vision_done: boolean
}

/** All pages of a set in upload and page order. Row level security limits this to the signed-in user. */
export async function loadPages(db: SupabaseClient, setId: string): Promise<PageRow[]> {
  const docs = await db.from("documents").select("id, filename, kind, cloudinary_id").eq("set_id", setId).order("created_at")
  if (docs.error) throw new Error(docs.error.message)
  const all: PageRow[] = []
  for (const { id, ...doc } of docs.data) {
    // PostgREST returns at most 1000 rows per request
    for (let from = 0; ; from += 1000) {
      const { data, error } = await db
        .from("pages")
        .select("id, number, text, low_text, vision_done")
        .eq("document_id", id)
        .order("number")
        .range(from, from + 999)
      if (error) throw new Error(error.message)
      all.push(...data.map((p) => ({ ...p, ...(doc as Pick<PageRow, "filename" | "kind" | "cloudinary_id">) })))
      if (data.length < 1000) break
    }
  }
  return all
}
