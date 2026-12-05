// Pure helpers, kept free of imports so `npm test` can load them directly.

export function resolveKey(header: string | null, env: { NODE_ENV?: string; OPENROUTER_API_KEY?: string }) {
  if (header?.trim()) return header.trim()
  // the developer key must never serve a deployed app
  return env.NODE_ENV === "development" ? env.OPENROUTER_API_KEY || null : null
}

export type SourcePage = { id: string; filename: string; kind: string; number: number; text: string }

// shortcut: every page gets an equal slice of the budget, so long sets lose page tails; replace with embedding search.
export function buildContext(pages: SourcePage[], maxChars: number) {
  const perPage = Math.floor(maxChars / Math.max(pages.length, 1))
  return pages
    .map((p, i) => {
      const place = `${p.kind === "pptx" ? "slide" : "page"} ${p.number}`
      const text = p.text.slice(0, perPage).replace(/<(\/?page)/gi, "&lt;$1")
      return `<page ref="${i + 1}" file="${p.filename.replace(/["<>]/g, "")}" at="${place}">\n${text}\n</page>`
    })
    .join("\n")
}

/** Turns the model's 1-based refs into page ids, dropping invented or repeated ones. */
export function refsToIds(refs: number[], pages: { id: string }[]) {
  return [...new Set(refs)].flatMap((r) => pages[r - 1]?.id ?? [])
}

/** Errors that will repeat on every following call: bad key, no credit, rate limit. */
export function isAccountError(error: unknown): boolean {
  const e = error as { statusCode?: number; lastError?: unknown }
  if (e?.lastError) return isAccountError(e.lastError)
  return [401, 402, 429].includes(e?.statusCode ?? 0)
}

/** The latest messages that have text, starting at a user turn because some providers require it. */
export function recentHistory<T extends { role: "user" | "assistant"; content: string }>(messages: T[], max = 12) {
  const recent = messages.filter((m) => m.content).slice(-max)
  const first = recent.findIndex((m) => m.role === "user")
  return first < 0 ? [] : recent.slice(first)
}

export function errorMessage(error: unknown): string {
  const e = error as { name?: string; statusCode?: number; lastError?: unknown }
  if (e?.lastError) return errorMessage(e.lastError)
  if (e?.statusCode === 401) return "OpenRouter rejected the API key."
  if (e?.statusCode === 402) return "The OpenRouter account has no credit left."
  if (e?.statusCode === 429) return "OpenRouter rate limit reached. Wait a moment and retry."
  if (e?.name === "TimeoutError" || e?.name === "AbortError") return "The model took too long to answer."
  return "The model request failed."
}
