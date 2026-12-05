"use client"

import { useState } from "react"
import { useCompletion } from "@ai-sdk/react"
import { ChatPanel, createChat } from "@/components/chat-panel"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { Spinner } from "@/components/ui/spinner"
import { keyHeaders } from "@/lib/api-key"

export function TopicSummary({ setId, topic }: { setId: string; topic: { id: string; title: string } }) {
  const { completion, complete, isLoading, error } = useCompletion({ id: topic.id, api: `/api/topics/${topic.id}/summary` })
  // held here so closing the side panel keeps the conversation
  const [sideChat] = useState(createChat)
  const generate = () => complete("", { headers: keyHeaders() })

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Card>
        <CardHeader>
          <CardTitle>{topic.title}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-4">
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error.message}</AlertDescription>
              </Alert>
            )}
            <div className="max-w-prose whitespace-pre-wrap text-sm leading-relaxed" aria-live="polite">
              {completion}
            </div>
            <div className="flex flex-wrap gap-2">
              {(!completion || error) && (
                <Button onClick={generate} disabled={isLoading}>
                  {isLoading && <Spinner />} Show summary
                </Button>
              )}
              <Sheet>
                <SheetTrigger render={<Button variant="outline" />}>Ask a side question</SheetTrigger>
                <SheetContent>
                  <SheetHeader>
                    <SheetTitle>Side question: {topic.title}</SheetTitle>
                  </SheetHeader>
                  <div className="mx-4 mb-4 min-h-0 flex-1">
                    <ChatPanel setId={setId} topicId={topic.id} chat={sideChat} />
                  </div>
                </SheetContent>
              </Sheet>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
