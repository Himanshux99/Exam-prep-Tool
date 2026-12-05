import Link from "next/link"
import { ChevronRight } from "lucide-react"
import { UploadForm } from "@/components/upload-form"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemTitle } from "@/components/ui/item"
import { createClient } from "@/lib/supabase/server"

export default async function Home() {
  const db = await createClient()
  const { data: sets, error } = await db.from("study_sets").select("id, title, created_at").order("created_at", { ascending: false })
  if (!error && sets.length === 0)
    return (
      <div className="mx-auto flex w-full max-w-md flex-col gap-4 pt-8">
        <h1 className="text-2xl font-semibold tracking-tight text-balance">Create your first study set</h1>
        <UploadForm />
      </div>
    )
  return (
    <div className="grid items-start gap-8 md:grid-cols-[1fr_22rem]">
      <section className="flex min-w-0 flex-col gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">Your study sets</h1>
        {error ? (
          <Alert variant="destructive">
            <AlertDescription>Could not load your study sets.</AlertDescription>
          </Alert>
        ) : (
          <ItemGroup>
            {sets.map((set) => (
              <Item key={set.id} variant="outline" role="listitem" render={<Link href={`/sets/${set.id}`} />}>
                <ItemContent>
                  <ItemTitle>{set.title}</ItemTitle>
                  <ItemDescription>Created {new Date(set.created_at).toLocaleDateString("en-GB")}</ItemDescription>
                </ItemContent>
                <ItemActions>
                  <ChevronRight className="size-4" />
                </ItemActions>
              </Item>
            ))}
          </ItemGroup>
        )}
      </section>
      <UploadForm />
    </div>
  )
}
