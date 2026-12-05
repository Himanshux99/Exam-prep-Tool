"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { checkFile } from "@/lib/files"
import { createClient } from "@/lib/supabase/client"

async function post(url: string, init: RequestInit) {
  const res = await fetch(url, { method: "POST", ...init })
  if (!res.ok) throw new Error(await res.text())
  return res.json()
}

export function UploadForm() {
  const router = useRouter()
  const [busy, setBusy] = useState(false)

  async function submit(form: FormData) {
    const files = form.getAll("files") as File[]
    const problem = files.map((f) => checkFile(f.name, f.size)).find((r) => "error" in r)
    if (problem) return void toast.error(problem.error)
    setBusy(true)
    try {
      const { id } = await post("/api/sets", { body: JSON.stringify({ title: form.get("title") }) })
      let uploaded = 0
      for (const file of files) {
        const body = new FormData()
        body.set("file", file)
        try {
          await post(`/api/sets/${id}/files`, { body })
          uploaded++
        } catch (e) {
          toast.error(`${file.name}: ${(e as Error).message}`)
        }
      }
      if (uploaded) router.push(`/sets/${id}`)
      else {
        // an empty set is a dead end: files cannot be added to it later
        const { error } = await createClient().from("study_sets").delete().eq("id", id)
        if (error) toast.error("Could not remove the empty study set.")
        router.refresh()
      }
    } catch (e) {
      toast.error((e as Error).message)
    }
    setBusy(false)
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>New study set</CardTitle>
      </CardHeader>
      <CardContent>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            submit(new FormData(e.currentTarget))
          }}
        >
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="title">Title</FieldLabel>
              <Input id="title" name="title" required maxLength={200} />
            </Field>
            <Field>
              <FieldLabel htmlFor="files">Files</FieldLabel>
              <Input id="files" name="files" type="file" accept=".pdf,.pptx" multiple required />
              <FieldDescription>PDF or PPTX, up to 10 MB each.</FieldDescription>
            </Field>
            <Button type="submit" disabled={busy}>
              {busy && <Spinner />} Upload
            </Button>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  )
}
