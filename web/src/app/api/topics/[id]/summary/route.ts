import { cachedAnswer, getKey, MODELS, streamAnswer } from "@/lib/llm"
import { PROMPT_VERSION } from "@/lib/llm/config"
import { loadPages } from "@/lib/pages"
import { getSession } from "@/lib/supabase/server"

export const maxDuration = 300

export async function POST(req: Request, { params }: RouteContext<"/api/topics/[id]/summary">) {
  const { id } = await params
  const { db, user } = await getSession()
  if (!user) return new Response("Sign in first.", { status: 401 })
  const topic = await db.from("topics").select("id, set_id, title, page_ids").eq("id", id).maybeSingle()
  if (!topic.data) return new Response("Topic not found.", { status: 404 })

  const cacheKey = { topic_id: id, model: MODELS.summary, prompt_version: PROMPT_VERSION }
  const cached = await db.from("summaries").select("content").match(cacheKey).maybeSingle()
  if (cached.data) return cachedAnswer(cached.data.content)

  const key = getKey(req)
  if (!key) return new Response("Add your OpenRouter API key first.", { status: 400 })
  const pages = (await loadPages(db, topic.data.set_id)).filter((p) => topic.data!.page_ids.includes(p.id))
  return streamAnswer(
    { key, db },
    {
      purpose: "summary",
      pages,
      task: "You are an exam preparation teacher.",
      messages: [{ role: "user", content: `Summarise the topic "${topic.data.title}" for exam revision: key ideas, definitions, formulas and likely exam points.` }],
      onComplete: async (content) => {
        const { error } = await db.from("summaries").upsert({ ...cacheKey, content }, { onConflict: "topic_id,model,prompt_version" })
        if (error) console.error("summary cache failed:", error.message)
      },
    },
  )
}
