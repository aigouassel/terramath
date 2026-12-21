import type { UsagePeriod } from "../usage.ts";

/*
 * Every cache key of the app, in two families:
 *   public   the same for everyone (map, notions, sheets, search, discovery): kept a while, like the
 *            API's own `Cache-Control: public, max-age=300`
 *   account  the signed-in user's own data: always revalidated, and dropped at sign-out
 * Keys are arrays from general to specific: invalidating ["account", "quizzes"] also reaches
 * every quiz under it.
 */
export const keys = {
  public: ["public"] as const,
  notionGraph: () => ["public", "notions"] as const,
  notion: (slug: string) => ["public", "notions", slug] as const,
  library: () => ["public", "sheets"] as const,
  sheet: (id: string) => ["public", "sheets", id] as const,
  search: (query: string, limit: number) => ["public", "search", query, limit] as const,
  discoveryQuiz: (slug: string) => ["public", "discovery", slug] as const,
  exercises: () => ["public", "exercises"] as const,
  exercise: (id: string) => ["public", "exercises", id] as const,
  account: ["account"] as const,
  registry: () => ["account", "quizzes"] as const,
  // Under "account" even when public: what it holds depends on who asks (the owner sees more),
  // so it goes at sign-out.
  quiz: (slug: string) => ["account", "quizzes", slug] as const,
  // The user's latest draw of an exercise, which the page of a notion follows.
  latestDraw: () => ["account", "draws", "latest"] as const,
  // The user's most recent tutoring session on an exercise, which its page follows.
  tutoring: (questionId: string) => ["account", "tutoring", questionId] as const,
  usage: (period: UsagePeriod, timeZone: string) => ["account", "usage", period, timeZone] as const,
  anthropicKey: () => ["account", "anthropic-key"] as const,
  student: () => ["account", "student"] as const,
};
