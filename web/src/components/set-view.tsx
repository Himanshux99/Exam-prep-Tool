"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { toast } from "sonner"
import { ChatPanel } from "@/components/chat-panel"
import { TopicSummary } from "@/components/topic-summary"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemTitle } from "@/components/ui/item"
import { Spinner } from "@/components/ui/spinner"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { keyHeaders } from "@/lib/api-key"
import { createClient } from "@/lib/supabase/client"

type Doc = { id: string; filename: string; status: string; error: string | null }
type Topic = { id: string; title: string; description: string }

export function SetView({ setId, title }: { setId: string; title: string }) {
  const [docs, setDocs] = useState<Doc[]>()
  const [topics, setTopics] = useState<Topic[]>([])
  const [selected, setSelected] = useState<Topic>()
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    const db = createClient()
    const [d, t] = await Promise.all([
      db.from("documents").select("id, filename, jobs(status, error)").eq("set_id", setId).order("created_at"),
      db.from("topics").select("id, title, description").eq("set_id", setId).order("position"),
    ])
    if (d.error || t.error) return void toast.error("Could not load this study set.")
    setDocs(
      d.data.map(({ id, filename, jobs }) => {
        const job = [jobs].flat()[0]
        return { id, filename, status: job?.status ?? "queued", error: job?.error ?? null }
      }),
    )
    setTopics(t.data)
  }, [setId])

  const reading = !docs || docs.some((d) => d.status === "queued" || d.status === "processing")

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state is set after the request resolves
    load()
    if (!reading) return
    const timer = setInterval(load, 3000)
    return () => clearInterval(timer)
  }, [load, reading])

  async function generate() {
    setBusy(true)
    try {
      const res = await fetch(`/api/sets/${setId}/outline`, { method: "POST", headers: keyHeaders() })
      if (!res.ok) toast.error(await res.text())
      else await load()
    } catch {
      toast.error("The request failed. Check your connection.")
    }
    setBusy(false)
  }

  const current = selected ?? topics[0]
  const failed = docs?.filter((d) => d.status === "failed").length ?? 0
  const files = (
    <ItemGroup>
      {docs?.map((d) => (
        <Item key={d.id} variant="outline" size="sm" role="listitem">
          <ItemContent>
            <ItemTitle>{d.filename}</ItemTitle>
            {d.error && <ItemDescription>{d.error}</ItemDescription>}
          </ItemContent>
          <ItemActions>
            <Badge variant={d.status === "failed" ? "destructive" : "secondary"}>
              {(d.status === "queued" || d.status === "processing") && <Spinner />}
              {d.status}
            </Badge>
          </ItemActions>
        </Item>
      ))}
    </ItemGroup>
  )
  // shortcut: pane height assumes a one-line title; the page just scrolls a little if it wraps.
  const pane = "md:h-[calc(100dvh-12.5rem)] md:min-h-96"

  return (
    <>
      <div className="flex items-center gap-3">
        <Button variant="outline" size="icon-sm" nativeButton={false} aria-label="All study sets" render={<Link href="/" />}>
          <ArrowLeft />
        </Button>
        <h1 className="min-w-0 text-2xl font-semibold tracking-tight text-balance break-words">{title}</h1>
      </div>
      {!docs && (
        <div className="flex justify-center">
          <Spinner />
        </div>
      )}
      {topics.length === 0 ? (
        <div className="flex w-full max-w-2xl flex-col items-start gap-4">
          {files}
          <Button onClick={generate} disabled={busy || reading || !docs?.some((d) => d.status === "parsed")}>
            {busy && <Spinner />} Generate topic list
          </Button>
        </div>
      ) : (
        <Tabs defaultValue="topics">
          <TabsList>
            <TabsTrigger value="topics">Topics</TabsTrigger>
            <TabsTrigger value="chat">Chat</TabsTrigger>
            <TabsTrigger value="files">
              Files {failed > 0 && <Badge variant="destructive">{failed} failed</Badge>}
            </TabsTrigger>
          </TabsList>
          <TabsContent value="topics">
            {/* wide screens: list and summary scroll separately. Narrow: one at a time. */}
            <div className={`grid gap-4 md:grid-cols-[20rem_1fr] ${pane}`}>
              <div className={`min-h-0 overflow-y-auto p-1 ${selected ? "hidden md:block" : ""}`}>
                <ItemGroup>
                  {topics.map((t, i) => (
                    <Item
                      key={t.id}
                      size="xs"
                      variant={current.id === t.id ? "muted" : "outline"}
                      render={<button type="button" aria-pressed={current.id === t.id} onClick={() => setSelected(t)} />}
                    >
                      <ItemContent>
                        <div className="flex flex-col gap-1 text-left">
                          <ItemTitle>
                            {i + 1}. {t.title}
                          </ItemTitle>
                          <ItemDescription>{t.description}</ItemDescription>
                        </div>
                      </ItemContent>
                    </Item>
                  ))}
                </ItemGroup>
              </div>
              {/* keyed so a newly picked topic starts at the top */}
              <div key={current.id} className={`min-h-0 min-w-0 flex-col gap-3 overflow-y-auto p-1 ${selected ? "flex" : "hidden md:flex"}`}>
                {selected && (
                  <div className="md:hidden">
                    <Button variant="outline" size="sm" autoFocus onClick={() => setSelected(undefined)}>
                      <ArrowLeft /> All topics
                    </Button>
                  </div>
                )}
                <TopicSummary key={current.id} setId={setId} topic={current} />
              </div>
            </div>
          </TabsContent>
          {/* keepMounted so switching tabs does not discard the conversation */}
          <TabsContent value="chat" keepMounted>
            <div className="mx-auto h-[calc(100dvh-12.5rem)] min-h-96 w-full max-w-3xl">
              <ChatPanel setId={setId} />
            </div>
          </TabsContent>
          <TabsContent value="files">
            <div className="max-w-2xl">{files}</div>
          </TabsContent>
        </Tabs>
      )}
    </>
  )
}
