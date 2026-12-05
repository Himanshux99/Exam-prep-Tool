"use client"

import { useState } from "react"
import { KeyRound } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { readKey, saveKey } from "@/lib/api-key"

export function ApiKeySheet() {
  const [open, setOpen] = useState(false)
  const [value, setValue] = useState("")
  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (next) setValue(readKey())
        setOpen(next)
      }}
    >
      <SheetTrigger render={<Button variant="outline" />}>
        <KeyRound /> API key
      </SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>OpenRouter API key</SheetTitle>
          <SheetDescription>Model usage is billed to your own OpenRouter account.</SheetDescription>
        </SheetHeader>
        <form
          className="mx-4"
          onSubmit={(e) => {
            e.preventDefault()
            saveKey(value.trim())
            setOpen(false)
            toast.success(value.trim() ? "Key saved in this browser." : "Key removed.")
          }}
        >
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="api-key">Key</FieldLabel>
              <Input id="api-key" type="password" autoComplete="off" value={value} onChange={(e) => setValue(e.target.value)} />
              <FieldDescription>Stored only in this browser. Save an empty field to remove it.</FieldDescription>
            </Field>
            <Button type="submit">Save</Button>
          </FieldGroup>
        </form>
      </SheetContent>
    </Sheet>
  )
}
