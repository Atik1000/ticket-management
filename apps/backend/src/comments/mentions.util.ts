const MENTION_RE = /(?<![A-Za-z0-9_])@([A-Za-z0-9_-]{3,30})/g;

/**
 * Extract @username mentions from a comment body.
 * - Skips the leading @ inside emails (foo@bar.com → no mention).
 * - Returns a unique, lowercased list of usernames.
 */
export function extractMentions(body: string): string[] {
  if (!body) return [];
  const found = new Set<string>();
  for (const match of body.matchAll(MENTION_RE)) {
    found.add(match[1].toLowerCase());
  }
  return Array.from(found);
}
