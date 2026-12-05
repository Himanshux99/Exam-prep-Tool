import { notFound } from "next/navigation"
import { SetView } from "@/components/set-view"
import { createClient } from "@/lib/supabase/server"

export default async function SetPage({ params }: PageProps<"/sets/[id]">) {
  const { id } = await params
  const db = await createClient()
  const { data } = await db.from("study_sets").select("id, title").eq("id", id).maybeSingle()
  if (!data) notFound()
  return <SetView setId={data.id} title={data.title} />
}
