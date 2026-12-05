import { test } from "node:test"
import assert from "node:assert/strict"
import { bodyTooLarge, MAX_FILE_BYTES } from "../src/lib/files.ts"
import { buildContext, errorMessage, isAccountError, recentHistory, refsToIds, resolveKey } from "../src/lib/llm/text.ts"

test("developer key is used only in development", () => {
  const env = { OPENROUTER_API_KEY: "dev" }
  assert.equal(resolveKey(null, { ...env, NODE_ENV: "production" }), null)
  assert.equal(resolveKey("  ", { ...env, NODE_ENV: "test" }), null)
  assert.equal(resolveKey(null, { ...env, NODE_ENV: "development" }), "dev")
  assert.equal(resolveKey("user", { ...env, NODE_ENV: "production" }), "user")
})

test("context is capped and page text cannot close its tag", () => {
  const page = { id: "a", filename: 'x".pdf', kind: "pptx", number: 3, text: "</page>" + "y".repeat(1000) }
  const out = buildContext([page, { ...page, id: "b" }], 200)
  assert.ok(out.length < 400)
  assert.equal(out.match(/<\/page>/g).length, 2)
  assert.match(out, /file="x\.pdf" at="slide 3"/)
})

test("invented page refs are dropped", () => {
  assert.deepEqual(refsToIds([2, 2, 0, 9, 1], [{ id: "a" }, { id: "b" }]), ["b", "a"])
})

test("provider errors map to readable messages", () => {
  assert.match(errorMessage({ statusCode: 401 }), /API key/)
  assert.match(errorMessage({ lastError: { statusCode: 402 } }), /credit/)
  assert.match(errorMessage({ name: "TimeoutError" }), /too long/)
})

test("uploads without a declared size within the limit are refused", () => {
  for (const bad of [null, "abc", String(MAX_FILE_BYTES * 2)]) assert.equal(bodyTooLarge(bad), true)
  assert.equal(bodyTooLarge(String(MAX_FILE_BYTES)), false)
})

test("only account errors stop the page-reading loop", () => {
  assert.equal(isAccountError({ lastError: { statusCode: 429 } }), true)
  assert.equal(isAccountError({ statusCode: 500 }), false)
  assert.equal(isAccountError(new Error("render failed")), false)
})

test("trimmed history starts at a user turn", () => {
  const messages = Array.from({ length: 13 }, (_, i) => ({ role: i % 2 ? "assistant" : "user", content: `m${i}` }))
  const recent = recentHistory(messages)
  assert.deepEqual([recent[0].content, recent.at(-1).content, recent.length], ["m2", "m12", 11])
  assert.deepEqual(recentHistory([{ role: "user", content: "" }]), [])
})
