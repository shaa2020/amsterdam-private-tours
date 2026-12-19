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
    <div className={`flex items-center gap-3 ${className ?? ""}`.trim()}>
      <FallbackBrandMark />
      <span className="flex flex-col leading-none min-w-0">
        <span className={`font-display font-bold tracking-tight text-foreground ${wordmarkClassName ?? "text-[22px] md:text-[26px]"}`.trim()}>
          {resolvedBrandName}
        </span>
        {showTagline && (
          <span className="hidden sm:block text-[9px] font-semibold uppercase tracking-[0.18em] text-primary/90 mt-1">
            {DEFAULT_BRAND_TAGLINE}
          </span>
        )}
      </span>
    </div>
  );
}

export function FallbackBrandMark() {
  // Black tile with Amsterdam's three crosses (the "XXX" of the city arms).
  const x = (cy: number) => (
    <path
      key={cy}
      d={`M16.5 ${cy - 4.5} L25.5 ${cy + 4.5} M25.5 ${cy - 4.5} L16.5 ${cy + 4.5}`}
      stroke="#d71920"
      strokeWidth="3"
      strokeLinecap="square"
    />
  );
  return (
    <svg width="40" height="40" viewBox="0 0 42 42" fill="none" aria-hidden="true" className="shrink-0">
      <rect x="1" y="1" width="40" height="40" rx="9" fill="#0a0a0a" />
      {[9.5, 21, 32.5].map(x)}
    </svg>
  );
}
