import { z } from "zod"
import { getKey, recentHistory, streamAnswer } from "@/lib/llm"
import { loadPages } from "@/lib/pages"
import { getSession } from "@/lib/supabase/server"

export const maxDuration = 300

const body = z.object({
  setId: z.uuid(),
  topicId: z.uuid().optional(),
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), parts: z.array(z.object({ type: z.string(), text: z.string().optional() })) }))
    .min(1),
})

export async function POST(req: Request) {
  const { db, user } = await getSession()
  if (!user) return new Response("Sign in first.", { status: 401 })
  const key = getKey(req)
  if (!key) return new Response("Add your OpenRouter API key first.", { status: 400 })
  const parsed = body.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return new Response("Invalid request.", { status: 400 })
  const { setId, topicId, messages } = parsed.data

  let pages = await loadPages(db, setId)
  let task = "You are an exam preparation teacher answering questions about the student's material."
  if (topicId) {
    const topic = await db.from("topics").select("title, page_ids").eq("id", topicId).eq("set_id", setId).maybeSingle()
    if (!topic.data) return new Response("Topic not found.", { status: 404 })
    pages = pages.filter((p) => topic.data!.page_ids.includes(p.id))
    task = `You are an exam preparation teacher answering a short side question about the topic "${topic.data.title}". Be brief.`
  }
  if (!pages.length) return new Response("There is no readable material yet.", { status: 409 })

  // cap history so a long conversation cannot grow the context without limit
  const history = recentHistory(
    messages.map((m) => ({
      role: m.role,
      content: m.parts.flatMap((p) => (p.type === "text" ? (p.text ?? "") : [])).join("").slice(0, 8000),
    })),
  )
  if (!history.length) return new Response("Ask a question first.", { status: 400 })
  return streamAnswer({ key, db }, { purpose: "chat", pages, task, messages: history })
}
