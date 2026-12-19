import { useEffect, useRef } from "react";
import { useRouterState } from "@tanstack/react-router";

/**
 * Site-wide motion for the public website, in one place:
 *  - a soft fade when you move to another page;
 *  - content fades up as it scrolls into view, with grid items (tour cards,
 *    destination tiles, reviews) following each other by a few milliseconds.
 *
 * Pages need no extra markup: headings, grid items, list steps, tables and
 * quotes inside <section>/<footer> are picked up automatically. Add
 * `data-reveal` to anything else that should animate, or `data-no-reveal` to
 * opt an element and everything inside it out.
 *
 * Content is only hidden by JavaScript, just before it is watched, so the page
 * is fully visible without JS and for search engines. Anything already on
 * screen when the page first loads is left alone (no flash). Visitors who
 * ask their device for reduced motion get no animation at all.
 */

const APP_PREFIXES = ["/admin", "/guide", "/driver", "/ops", "/staff", "/api", "/login", "/auth"];

const TARGETS = [
  "[data-reveal]",
  "section h2",
  "section h2 + p",
  "section .grid > *",
  "section ol > li",
  "section table",
  "section dl",
  "section blockquote",
  "footer .container-x > *",
].join(",");

const STAGGER_MS = 80;
const MAX_STAGGER_STEPS = 5;

function isAppPath(path: string) {
  return APP_PREFIXES.some((p) => path === p || path.startsWith(`${p}/`));
}

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export function SiteMotion({ children }: { children: React.ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const firstLoad = useRef(true);

  // Page change: fade the new page in. Opacity only: a transform here would
  // break the fixed header while it runs.
  useEffect(() => {
    const el = wrapRef.current;
    const initial = firstLoad.current;
    firstLoad.current = false;
    if (!el || initial || isAppPath(pathname) || prefersReducedMotion()) return;
    el.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: 420,
      easing: "cubic-bezier(0.16, 1, 0.3, 1)",
    });
  }, [pathname]);

  // Scroll reveal for the page that is now showing.
  useEffect(() => {
    if (isAppPath(pathname) || prefersReducedMotion()) return;
    if (typeof IntersectionObserver === "undefined") return;
    const root = wrapRef.current;
    if (!root) return;
    const onFirstLoad = !document.documentElement.dataset.motionReady;
    document.documentElement.dataset.motionReady = "1";

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          // Reveal what scrolls into view, and anything the visitor jumped
          // past (anchor links, End key, fast flicks), so nothing stays hidden.
          if (!entry.isIntersecting && entry.boundingClientRect.top > 0) continue;
          const t = entry.target as HTMLElement;
          t.classList.add("motion-in");
          io.unobserve(t);
          // Drop the helper classes once finished, so hover transitions and
          // transforms that belong to the element itself work normally.
          window.setTimeout(() => {
            t.classList.remove("motion", "motion-in");
            t.style.removeProperty("--motion-delay");
          }, 1400);
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" },
    );

    // Wait a frame so the new page's DOM is in place.
    const raf = window.requestAnimationFrame(() => {
      const chosen: HTMLElement[] = [];
      const fold = window.innerHeight;
      root.querySelectorAll<HTMLElement>(TARGETS).forEach((el) => {
        if (el.closest("[data-no-reveal], header, nav, [role=dialog], .fixed")) return;
        // Skip anything inside an element we already animate.
        if (el.parentElement?.closest(".motion")) return;
        if (onFirstLoad && el.getBoundingClientRect().top < fold) return;
        const parent = el.parentElement;
        let step = 0;
        if (parent && getComputedStyle(parent).display === "grid") {
          step = Math.min(Array.prototype.indexOf.call(parent.children, el), MAX_STAGGER_STEPS);
        }
        el.style.setProperty("--motion-delay", `${step * STAGGER_MS}ms`);
        el.classList.add("motion");
        chosen.push(el);
      });
      chosen.forEach((el) => io.observe(el));
    });

    return () => {
      window.cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [pathname]);

  return <div ref={wrapRef}>{children}</div>;
}
