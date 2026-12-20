import { ADDONS } from "@/lib/addons";

/** Optional extras checklist used by both booking forms. */
export function AddonPicker({
  value,
  onChange,
  transfer = false,
}: {
  value: string[];
  onChange: (next: string[]) => void;
  transfer?: boolean;
}) {
  const list = transfer ? ADDONS.filter((a) => a.id === "child-seats") : ADDONS;
  if (!list.length) return null;
  const toggle = (id: string) => onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id]);
  return (
    <div>
      <label className="text-[10px] uppercase tracking-widest text-body font-bold block mb-2">Make it special (optional)</label>
      <div className="space-y-2">
        {list.map((a) => {
          const on = value.includes(a.id);
          return (
            <button
              key={a.id}
              type="button"
              onClick={() => toggle(a.id)}
              aria-pressed={on}
              className={`w-full flex items-center gap-3 text-left px-3.5 py-3 border rounded-[2px] transition-colors ${
                on ? "border-gold bg-gold/5" : "border-border hover:border-ink/30"
              }`}
            >
              <span
                className={`h-4 w-4 shrink-0 rounded-[3px] border grid place-items-center text-[10px] leading-none ${
                  on ? "bg-gold border-gold text-white" : "border-ink/30"
                }`}
              >
                {on ? "✓" : ""}
              </span>
              <span className="flex-1 min-w-0">
                <span className="block text-[13px] font-medium text-ink">{a.title}</span>
                <span className="block text-[11px] text-body">{a.detail}</span>
              </span>
              <span className="text-[12px] font-semibold text-ink whitespace-nowrap">
                {a.priceCents ? `+€${(a.priceCents / 100).toFixed(0)}` : "Free"}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
