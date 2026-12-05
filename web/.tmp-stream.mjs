import { streamText, createUIMessageStreamResponse, toUIMessageStream } from "ai"
import { MockLanguageModelV4 } from "ai/test"
import { errorMessage } from "./src/lib/llm/text.ts"
const [name, consume] = [process.argv[2], process.argv[3] === "consume"]
let seen = []
process.on("unhandledRejection", () => seen.push("unhandledRejection"))
process.on("uncaughtException", (e, origin) => seen.push(origin))
const err = Object.assign(new Error("no"), { statusCode: 401 })
const doStream = name === "request" ? async () => { throw err } : async () => ({ stream: new ReadableStream({ start: (c) => c.error(err) }) })
const result = streamText({ model: new MockLanguageModelV4({ doStream }), prompt: "p", maxRetries: 0, onError: () => {} })
if (consume) result.consumeStream()
let out
try { const body = await createUIMessageStreamResponse({ stream: toUIMessageStream({ stream: result.stream, onError: errorMessage }) }).text(); out = body.includes("rejected the API key") ? "client got message" : "body: " + body.slice(0, 300) }
catch (e) { out = "response stream threw: " + e.message }
await new Promise((r) => setTimeout(r, 300))
console.log("RESULT", name, consume ? "with" : "without", "consumeStream |", out, "| process errors:", seen.join(",") || "none")
