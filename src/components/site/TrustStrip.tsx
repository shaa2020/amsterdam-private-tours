import { Car, RotateCcw, Wallet, Users } from "lucide-react";
import { useSiteBrand } from "@/lib/brand";


/**
 * Permanent trust band. Always visible — it answers the questions travellers
 * ask before they are willing to book with a company abroad.
 */
export function TrustStrip() {
  const { onlinePayments } = useSiteBrand();
  const ITEMS = [
    { Icon: Car, k: "Private car & driver" },
    { Icon: RotateCcw, k: "Free cancellation 24h" },
    { Icon: Wallet, k: onlinePayments ? "20% deposit to book" : "Book now, pay later" },
    { Icon: Users, k: "One price per group" },
  ];
  return (
    <section className="border-y border-ink/10 bg-white">
      <ul className="container-x py-4 md:py-6 grid grid-cols-2 lg:grid-cols-4 gap-x-3 gap-y-3 lg:gap-x-4">
        {ITEMS.map(({ Icon, k }) => (
          <li key={k} className="flex items-center gap-2 min-w-0">
            <Icon className="h-[18px] w-[18px] shrink-0 text-gold" strokeWidth={1.9} />
            <span className="text-[12.5px] sm:text-[14px] font-semibold text-ink leading-tight">{k}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
