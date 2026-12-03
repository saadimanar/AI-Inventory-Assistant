import { clsx, type ClassValue } from "clsx"
import { extendTailwindMerge } from "tailwind-merge"

/**
 * tailwind-merge that knows the design tokens from app/globals.css (@theme),
 * so e.g. `text-label` overrides `text-body` and `rounded-full` overrides
 * `rounded-control` instead of both classes being kept.
 */
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ["title", "value", "value-sm", "card-title", "body", "label", "section"],
      radius: ["card", "control", "nav"],
      shadow: ["popover"],
      container: ["form"],
      spacing: ["sidebar", "sidebar-collapsed", "topbar"],
      color: ["faint", "accent-soft", "success", "subtle", "hover", "warning"],
    },
  },
})

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
