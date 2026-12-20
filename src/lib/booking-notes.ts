/** Splits the automatic lines out of the booking notes so only real info is shown once. */
export function parseNotes(notes: string | null) {
  const out = { extras: [] as string[], promo: "", deposit: "", pickup: "", guestNote: "" };
  if (!notes) return out;
  const rest: string[] = [];
  for (const raw of notes.split(/\n\s*\n|\n/)) {
    const line = raw.trim();
    if (!line) continue;
    if (/^Preferred time:|^Duration:/i.test(line)) continue;
    if (/^Meetup point( —|:)|^Hotel pickup( —|:)/i.test(line)) {
      if (!out.pickup) out.pickup = line.replace(/^(Meetup point|Hotel pickup)( —|:)\s*/i, "");
      continue;
    }
    if (/^Extras:/i.test(line)) {
      out.extras = line
        .replace(/^Extras:\s*/i, "")
        .split(/,\s*(?![^()]*\))/)
        .map((x) => x.trim())
        .filter(Boolean);
      continue;
    }
    if (/^Promo code /i.test(line)) {
      out.promo = line;
      continue;
    }
    if (/^Deposit \d+%/i.test(line)) {
      out.deposit = line;
      continue;
    }
    rest.push(line);
  }
  out.guestNote = rest.join("\n");
  return out;
}

