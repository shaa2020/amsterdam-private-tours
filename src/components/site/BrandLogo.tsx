import { DEFAULT_BRAND_TAGLINE, useSiteBrand } from "@/lib/brand";

type BrandLogoProps = {
  brandName?: string;
  logoUrl?: string | null;
  showTagline?: boolean;
  imageHeightClassName?: string;
  wordmarkClassName?: string;
  className?: string;
};

export function BrandLogo({
  brandName,
  logoUrl,
  showTagline = false,
  imageHeightClassName = "h-10",
  wordmarkClassName,
  className,
}: BrandLogoProps) {
  const brand = useSiteBrand();
  const resolvedBrandName = brandName ?? brand.brandName;
  const resolvedLogoUrl = logoUrl === undefined ? brand.logoUrl : logoUrl;

  if (resolvedLogoUrl) {
    return (
      <div className={`flex items-center ${className ?? ""}`.trim()}>
        <img
          src={resolvedLogoUrl}
          alt={resolvedBrandName}
          className={`${imageHeightClassName} w-auto max-w-[220px] object-contain`.trim()}
        />
      </div>
    );
  }

  return (
    <Wordmark
      name={resolvedBrandName}
      className={`${wordmarkClassName ?? "text-[28px]"} ${className ?? ""}`.trim()}
    />
  );
}

/**
 * The QUE Holland logo, drawn in code so it stays sharp at every size.
 *
 * The first word is set large, with its Q drawn as a ring around a red Dutch
 * sun (the same sun as in the site's artwork); the rest of the name sits
 * underneath in spaced red capitals. Sized by font-size: pass a text-[…]
 * class. Colour follows currentColor, so it works on light and dark.
 */
export function Wordmark({ name, className = "" }: { name: string; className?: string }) {
  const [first, ...rest] = name.trim().split(/\s+/);
  const sub = rest.join(" ");
  const startsWithQ = /^q/i.test(first);
  return (
    <span className={`inline-flex flex-col leading-none ${className}`} aria-label={name} role="img">
      <span aria-hidden="true" className="flex items-end font-display font-extrabold uppercase tracking-[-0.035em]">
        {startsWithQ ? (
          <>
            <QMark className="h-[0.88em] w-auto mb-[0.02em] mr-[0.01em]" />
            {first.slice(1)}
          </>
        ) : (
          first
        )}
      </span>
      {sub && (
        <span
          aria-hidden="true"
          className="mt-[0.2em] pl-[0.05em] font-display font-semibold uppercase text-[0.25em] tracking-[0.5em] text-gold"
        >
          {sub}
        </span>
      )}
    </span>
  );
}

/** The Q with the red sun. Ring and tail use currentColor. */
export function QMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 54 54" className={className} aria-hidden="true">
      <circle cx="25" cy="25" r="20" fill="none" stroke="currentColor" strokeWidth="10" />
      <circle cx="25" cy="25" r="8.5" fill="#d71920" />
      <path d="M33 36 L47 52" stroke="currentColor" strokeWidth="10" />
    </svg>
  );
}

export function FallbackBrandMark() {
  return (
    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-ink text-white">
      <QMark className="h-6 w-6" />
    </span>
  );
}
