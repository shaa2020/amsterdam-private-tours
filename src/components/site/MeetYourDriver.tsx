import { Link } from "@tanstack/react-router";
import { useSiteBrand } from "@/lib/brand";

/** Personal introduction from the driver. Renders nothing until set in Admin → Settings → Homepage. */
export function MeetYourDriver() {
  const { driver } = useSiteBrand();
  if (!driver) return null;
  return (
    <section className="bg-white">
      <div className="container-x py-14 md:py-20 grid md:grid-cols-[minmax(0,380px)_1fr] gap-8 md:gap-14 items-center">
        <div className="relative mx-auto w-full max-w-[380px]">
          <div className="aspect-[4/5] overflow-hidden rounded-[6px] bg-cloud">
            <img src={driver.photoUrl} alt={driver.name ? `${driver.name}, your driver` : "Your driver"} className="h-full w-full object-cover" loading="lazy" />
          </div>
          <span className="absolute -bottom-3 left-5 rounded-full bg-gold px-4 py-1.5 text-[11px] font-semibold uppercase tracking-widest text-white">
            Your driver
          </span>
        </div>
        <div>
          <p className="eyebrow text-gold mb-3">Meet your driver</p>
          <h2 className="font-display text-[28px] md:text-[40px] font-semibold text-ink leading-tight tracking-tight">
            {driver.name ? `Hi, I'm ${driver.name}.` : "Hi, nice to meet you."}
          </h2>
          <div className="mt-5 space-y-4 text-[15px] md:text-base leading-relaxed text-body max-w-xl">
            {driver.bio.split(/\n+/).map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
          <Link
            to="/tours"
            className="mt-7 inline-flex items-center justify-center rounded-full bg-ink px-7 py-3.5 text-[12px] font-semibold uppercase tracking-widest text-white hover:bg-gold transition-colors"
          >
            Plan a day together →
          </Link>
        </div>
      </div>
    </section>
  );
}
