import "server-only"
import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"

export async function createClient() {
  const store = await cookies()
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options))
        } catch {
          // server components cannot set cookies; proxy.ts refreshes them
        }
      },
    },
  })
}

export async function getSession() {
  const db = await createClient()
  const { data } = await db.auth.getUser()
  return { db, user: data.user }
}
