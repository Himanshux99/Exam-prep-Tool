import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function GET(req: Request) {
  const url = new URL(req.url)
  const code = url.searchParams.get("code")
  const db = await createClient()
  const ok = code && !(await db.auth.exchangeCodeForSession(code)).error
  return NextResponse.redirect(new URL(ok ? "/" : "/login?error=1", url))
}
