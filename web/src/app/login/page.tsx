"use client"

import { use } from "react"
import { toast } from "sonner"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { createClient } from "@/lib/supabase/client"

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  const { error: failed } = use(searchParams)
  async function signIn() {
    const { error } = await createClient().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${location.origin}/auth/callback` },
    })
    if (error) toast.error(error.message)
  }
  return (
    <div className="flex flex-1 items-center justify-center pb-16">
      <div className="w-full max-w-sm">
        <Card>
          <CardHeader>
            <CardTitle>Sign in</CardTitle>
            <CardDescription>Upload your lecture files and study them topic by topic.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4">
              {failed && (
                <Alert variant="destructive">
                  <AlertDescription>Sign-in did not complete. Please try again.</AlertDescription>
                </Alert>
              )}
              <Button onClick={signIn}>Continue with Google</Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
