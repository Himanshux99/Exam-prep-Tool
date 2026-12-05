# Exam Prep Teacher

Students upload PDF/PPTX files and get an ordered topic list, topic summaries, side questions and a main chat.

Scope, stack and LLM rules: @stack-and-llm-layer.md

## UI rules (strict)

Use only **shadcn/ui** and **React Bits** (https://reactbits.dev) components.

- **shadcn/ui** covers all functional UI: forms, buttons, dialogs, chat, lists, navigation.
- **React Bits** is for decorative animation only: landing page, hero, loading and empty states. Never on the study or chat screens; use shadcn there.
- **Never modify component CSS:**
  - Do not edit component source files or their stylesheets (including `components/ui/*` and added React Bits files).
  - Do not restyle components with `className` or `style` overrides. Use their built-in props and variants.
  - Layout classes (grid, flex, gap, margin, width) are allowed on wrapper elements only.
- **Theme:** keep the default shadcn theme, with light and dark mode. Do not edit the theme variables in `globals.css` by hand.
- **Missing component:** first compose existing shadcn/React Bits components. If that is not enough, ask before writing a custom component or adding another UI library.

## Adding components

- shadcn: `npx shadcn@latest add <component>`
- React Bits, always the TypeScript + Tailwind (`TS-TW`) variant: `npx shadcn@latest add @react-bits/<ComponentName>-TS-TW`

## Undecided

- Hosting: ask before choosing a host or adding host-specific setup.
