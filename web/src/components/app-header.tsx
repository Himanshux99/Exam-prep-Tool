"use client"

import Link from "next/link"
import { Monitor, Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"
import { ApiKeySheet } from "@/components/api-key-sheet"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Separator } from "@/components/ui/separator"

export function AppHeader() {
  const { setTheme } = useTheme()
  return (
    <header>
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-2 p-4">
        <div className="-ml-2.5">
          <Button variant="link" nativeButton={false} render={<Link href="/" />}>
            Exam Prep Teacher
          </Button>
        </div>
        <div className="flex gap-2">
          <ApiKeySheet />
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="outline" size="icon" aria-label="Change theme" />}>
              <Sun className="dark:hidden" />
              <Moon className="hidden dark:block" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => setTheme("light")}>
                <Sun /> Light
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setTheme("dark")}>
                <Moon /> Dark
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setTheme("system")}>
                <Monitor /> System
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      <Separator />
    </header>
  )
}
