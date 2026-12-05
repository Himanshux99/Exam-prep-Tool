export const MODELS = {
  // free OpenRouter models only; they are rate limited. outline needs structured output, vision needs image input.
  outline: "nvidia/nemotron-3.5-super-vl:free",
  summary: "google/gemma-4-31b-it:free",
  chat: "google/gemma-4-31b-it:free",
  vision: "nvidia/nemotron-3.5-super-vl:free",
} as const

// Bump when the summary prompt changes so cached summaries are regenerated.
export const PROMPT_VERSION = "1"

export const MAX_CONTEXT_CHARS = 120_000
export const TIMEOUT_MS = 120_000
// shortcut: only the first 20 unread low-text PDF pages per outline run go to the vision model; batch in the worker flow if decks are mostly scans.
export const MAX_VISION_PAGES = 20
