// Lineup text helpers shared by the server and the browser.

/** Lower-case, single-spaced: how names are matched (and stored as `nameKey`). */
export const communityKey = (name: string) => name.trim().toLowerCase().replace(/\s+/g, " ");

/** " b2b ", " b3b ", " B2B " and so on: artists playing back to back. */
export const BACK_TO_BACK = /\s+b\d+b\s+/i;

const clean = (s: string) => s.trim().replace(/\s+/g, " ");

/** "A b2b B" → ["A", "B"]; a solo act is one name. Duplicates dropped. */
export function splitAct(slot: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of slot.split(BACK_TO_BACK)) {
    const name = clean(part);
    const key = communityKey(name);
    if (!name || seen.has(key)) continue;
    seen.add(key);
    out.push(name);
  }
  return out;
}

/** "A, B b2b C\nD" → [["A"], ["B", "C"], ["D"]]: one act per comma or line,
 *  in running order, repeated acts dropped. */
export function parseLineup(raw: string): string[][] {
  const seen = new Set<string>();
  const out: string[][] = [];
  for (const part of raw.split(/[,\n]/)) {
    const names = splitAct(part);
    const key = names.map(communityKey).join(" + ");
    if (!names.length || seen.has(key)) continue;
    seen.add(key);
    out.push(names);
  }
  return out;
}

/** "Jamie Black, Funsyde, Calix" (or "A b3b B b3b C") → each name once, in
 *  order: who's in a set, as typed on an artist's page. */
export function parseMembers(raw: string): string[] {
  const seen = new Set<string>();
  return raw
    .split(/[,\n]/)
    .flatMap(splitAct)
    .filter((name) => {
      const key = communityKey(name);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

/** "b2b" for two, "b3b" for three, and so on. */
export const connector = (n: number) => `b${n}b`;

/** ["A", "B"] → "A b2b B"; ["A", "B", "C"] → "A b3b B b3b C". */
export const actName = (names: string[]) => names.join(` ${connector(names.length)} `);

/** Whether a b2b or b3b set goes by a name of its own, rather than just
 *  saying who's in it. "A b2b B b2b C", "A b3b B b3b C" and "C b3b A b3b B"
 *  all just say who's in it. */
export function hasNickname(name: string, memberNames: string[]): boolean {
  if (memberNames.length < 2) return false;
  const who = (names: string[]) => names.map(communityKey).sort().join("\n");
  return who(splitAct(name)) !== who(memberNames);
}

/** How an act reads as plain text: "A b2b B", or "Nickname (A b2b B)". */
export const actLabel = (name: string, memberNames: string[]) =>
  hasNickname(name, memberNames) ? `${name} (${actName(memberNames)})` : name;
