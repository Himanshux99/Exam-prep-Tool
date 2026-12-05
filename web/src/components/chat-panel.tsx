"use client"

import { useState } from "react"
import { Chat, useChat, type UIMessage } from "@ai-sdk/react"
import { DefaultChatTransport } from "ai"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Bubble, BubbleContent } from "@/components/ui/bubble"
import { Button } from "@/components/ui/button"
import { Empty, EmptyDescription, EmptyHeader } from "@/components/ui/empty"
import { Input } from "@/components/ui/input"
import { Message, MessageContent } from "@/components/ui/message"
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@/components/ui/message-scroller"
import { Spinner } from "@/components/ui/spinner"
import { keyHeaders } from "@/lib/api-key"

export const createChat = () => new Chat<UIMessage>({ transport: new DefaultChatTransport({ api: "/api/chat" }) })

// shortcut: conversations are kept in memory only; add a messages table when users need history across reloads.
// pass `chat` to keep a conversation alive while the panel itself is unmounted
export function ChatPanel({ setId, topicId, chat }: { setId: string; topicId?: string; chat?: Chat<UIMessage> }) {
  const [own] = useState(() => chat ?? createChat())
  const { messages, sendMessage, status, error } = useChat({ chat: own })
  const [input, setInput] = useState("")
  const busy = status === "submitted" || status === "streaming"

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      <div className="min-h-0 flex-1">
        {messages.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyDescription>{topicId ? "Ask anything about this topic." : "Ask anything about your files."}</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <MessageScrollerProvider autoScroll>
            <MessageScroller>
              <MessageScrollerViewport>
                <MessageScrollerContent>
                  {messages.map((m) => (
                    <MessageScrollerItem key={m.id} messageId={m.id} scrollAnchor={m.role === "user"}>
                      <Message align={m.role === "user" ? "end" : "start"}>
                        <MessageContent>
                          <Bubble variant={m.role === "user" ? "default" : "ghost"} align={m.role === "user" ? "end" : "start"}>
                            <BubbleContent>
                              <div className="whitespace-pre-wrap">{m.parts.map((p) => (p.type === "text" ? p.text : "")).join("")}</div>
                            </BubbleContent>
                          </Bubble>
                        </MessageContent>
                      </Message>
                    </MessageScrollerItem>
                  ))}
                </MessageScrollerContent>
              </MessageScrollerViewport>
              <MessageScrollerButton />
            </MessageScroller>
          </MessageScrollerProvider>
        )}
      </div>
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      )}
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          if (!input.trim() || busy) return
          sendMessage({ text: input }, { headers: keyHeaders(), body: { setId, topicId } })
          setInput("")
        }}
      >
        <Input aria-label="Your question" value={input} onChange={(e) => setInput(e.target.value)} maxLength={8000} />
        <Button type="submit" disabled={busy || !input.trim()}>
          {busy && <Spinner />} Send
        </Button>
      </form>
    </div>
  )
}
