import { z } from "zod"
import { getSession } from "@/lib/supabase/server"

const body = z.object({ title: z.string().trim().min(1).max(200) })

export async function POST(req: Request) {
  const { db, user } = await getSession()
  if (!user) return new Response("Sign in first.", { status: 401 })
  const parsed = body.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return new Response("A title is required.", { status: 400 })
  const { data, error } = await db.from("study_sets").insert(parsed.data).select("id").single()
  if (error) return new Response("Could not create the study set.", { status: 500 })
  return Response.json(data)
}
