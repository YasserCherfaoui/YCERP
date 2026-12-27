import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function normalizeSearchText(value: string): string {
  return value.trim().replace(/\s+/g, " ").toLowerCase()
}

export function matchesSearch(
  target: string | null | undefined,
  query: string
): boolean {
  const tokens = normalizeSearchText(query).split(" ").filter(Boolean)
  if (tokens.length === 0) return true
  if (!target) return false
  const normalizedTarget = normalizeSearchText(target)
  return tokens.every((token) => normalizedTarget.includes(token))
}
