import { createFileRoute, Link } from "@tanstack/react-router";
import { Sparkles, Pencil, Trash2, ExternalLink, Clock } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AdminShell } from "@/components/admin/AdminShell";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/tours/")({
  component: AdminToursPage,
});

type Row = {
  id: string;
  slug: string;
  title: string;
  category: string;
  price_from: number;
  sale_price: number | null;
  published: boolean;
  featured: boolean;
  image_url: string | null;
  sort_order: number;
};

function AdminToursPage() {
  const qc = useQueryClient();
  const { data = [], isLoading } = useQuery({
    queryKey: ["admin-tours"],
    queryFn: async (): Promise<Row[]> => {
      const { data, error } = await supabase
        .from("tours")
        .select("id, slug, title, category, price_from, sale_price, published, featured, image_url, sort_order")
        .order("sort_order", { ascending: true });
      if (error) throw error;
      return data as Row[];
    },
  });

  const { data: durationCounts = {} } = useQuery({
    queryKey: ["admin-tours-duration-counts"],
    queryFn: async (): Promise<Record<string, number>> => {
      const { data, error } = await supabase
        .from("tour_options")
        .select("tour_id")
        .eq("is_active", true);
      if (error) throw error;
      const counts: Record<string, number> = {};
      for (const row of data as { tour_id: string }[]) {
        counts[row.tour_id] = (counts[row.tour_id] ?? 0) + 1;
      }
      return counts;
    },
  });

  const togglePublish = async (id: string, value: boolean) => {
    const { error } = await supabase.from("tours").update({ published: value }).eq("id", id);
    if (error) return toast.error(error.message);
    toast.success(value ? "Published" : "Unpublished");
    qc.invalidateQueries({ queryKey: ["admin-tours"] });
    qc.invalidateQueries({ queryKey: ["tours", "public"] });
  };

  const remove = async (id: string, title: string) => {
    if (!confirm(`Delete "${title}"? This cannot be undone.`)) return;
    const { error } = await supabase.from("tours").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Deleted");
    qc.invalidateQueries({ queryKey: ["admin-tours"] });
    qc.invalidateQueries({ queryKey: ["tours", "public"] });
  };

  return (
    <AdminShell requires="tours.manage">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-6">
        <div>
          <h1 className="text-2xl font-display font-bold">Tours</h1>
          <p className="text-sm text-muted-foreground">
            {data.filter((t) => t.published).length} live on the site · {data.length} total
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
          <Link
            to="/admin/tours/$id"
            params={{ id: "new" }}
            search={{ ai: true }}
            className="px-4 py-2.5 rounded-md border border-primary/40 bg-primary/10 text-primary text-sm font-semibold hover:bg-primary/15 inline-flex items-center justify-center gap-2"
          >
            <Sparkles className="w-4 h-4" /> Write with AI
          </Link>
          <Link
            to="/admin/tours/$id"
            params={{ id: "new" }}
            search={{}}
            className="px-4 py-2.5 rounded-md bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 inline-flex items-center justify-center"
          >
            + New tour
          </Link>
        </div>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : data.length === 0 ? (
        <div className="border border-dashed border-border rounded-xl p-12 text-center bg-card">
          <p className="text-sm text-muted-foreground">No tours yet.</p>
        </div>
      ) : (
        <>
        {/* Phone: one card per tour */}
        <ul className="md:hidden space-y-3">
          {data.map((t) => {
            const onSale = !!t.sale_price && t.sale_price > 0 && t.sale_price < t.price_from;
            const n = durationCounts[t.id] ?? 0;
            return (
              <li key={t.id} className="overflow-hidden rounded-2xl border border-border bg-card">
                <Link to="/admin/tours/$id" params={{ id: t.id }} search={{}} className="flex gap-3 p-3">
                  {t.image_url ? (
                    <img src={t.image_url} alt="" loading="lazy" className="h-[72px] w-[72px] shrink-0 rounded-xl object-cover" />
                  ) : (
                    <div className="h-[72px] w-[72px] shrink-0 rounded-xl bg-muted" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold leading-snug text-foreground line-clamp-2">{t.title}</p>
                    <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                      <span className="font-semibold text-foreground">
                        {onSale ? (
                          <>
                            <span className="text-primary">€{t.sale_price}</span>{" "}
                            <span className="font-normal line-through text-muted-foreground">€{t.price_from}</span>
                          </>
                        ) : (
                          <>from €{t.price_from}</>
                        )}
                      </span>
                      {n > 0 && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" /> {n} length{n === 1 ? "" : "s"}
                        </span>
                      )}
                    </p>
                  </div>
                </Link>
                <div className="flex items-center gap-2 border-t border-border bg-muted/30 px-3 py-2">
                  <button
                    type="button"
                    onClick={() => togglePublish(t.id, !t.published)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                      t.published ? "bg-ink text-white" : "border border-dashed border-black/25 text-muted-foreground"
                    }`}
                    title={t.published ? "Tap to hide from the website" : "Tap to show on the website"}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${t.published ? "bg-primary" : "bg-black/30"}`} />
                    {t.published ? "Live" : "Hidden"}
                  </button>
                  <span className="flex-1" />
                  {t.published && (
                    <a
                      href={`/tours/${t.slug}`}
                      target="_blank"
                      rel="noreferrer"
                      className="grid h-8 w-8 place-items-center rounded-md text-muted-foreground hover:bg-accent"
                      aria-label="View on website"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => remove(t.id, t.title)}
                    className="grid h-8 w-8 place-items-center rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                    aria-label={`Delete ${t.title}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <Link
                    to="/admin/tours/$id"
                    params={{ id: t.id }}
                    search={{}}
                    className="inline-flex items-center gap-1.5 rounded-md bg-ink px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    <Pencil className="w-3.5 h-3.5" /> Edit
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>

        <div className="hidden md:block overflow-x-auto rounded-xl border border-border bg-card">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="text-left p-3">Tour</th>
                <th className="text-left p-3 hidden md:table-cell">Category</th>
                <th className="text-left p-3 hidden sm:table-cell">From</th>
                <th className="text-left p-3">Status</th>
                <th className="text-right p-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.map((t) => (
                <tr key={t.id} className="border-t border-border">
                  <td className="p-3">
                    <div className="flex items-center gap-3">
                      {t.image_url ? (
                        <img src={t.image_url} alt="" className="w-12 h-12 rounded object-cover" />
                      ) : (
                        <div className="w-12 h-12 rounded bg-muted" />
                      )}
                      <div>
                        <p className="font-medium text-foreground">{t.title}</p>
                        <p className="text-xs text-muted-foreground">/{t.slug}</p>
                        {(durationCounts[t.id] ?? 0) > 0 && (
                          <Link
                            to="/admin/tours/$id"
                            params={{ id: t.id }}
                            search={{}}
                            hash="tour-options-manager"
                            className="inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-primary/10 text-primary hover:bg-primary/20"
                          >
                            Durations: {durationCounts[t.id]}
                          </Link>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="p-3 hidden md:table-cell text-muted-foreground">{t.category}</td>
                  <td className="p-3 hidden sm:table-cell">
                    {t.sale_price && t.sale_price > 0 && t.sale_price < t.price_from ? (
                      <span className="inline-flex items-baseline gap-1.5">
                        <span className="font-semibold text-red-600">€{t.sale_price}</span>
                        <span className="text-xs text-muted-foreground line-through">€{t.price_from}</span>
                      </span>
                    ) : (
                      <>€{t.price_from}</>
                    )}
                  </td>
                  <td className="p-3">
                    <button
                      onClick={() => togglePublish(t.id, !t.published)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                        t.published
                          ? "bg-primary/15 text-primary"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {t.published ? "Published" : "Draft"}
                    </button>
                  </td>
                  <td className="p-3 text-right">
                    <div className="inline-flex gap-1">
                      <Link
                        to="/admin/tours/$id"
                        params={{ id: t.id }}
                        search={{}}
                        className="px-2.5 py-1 text-xs rounded border border-border hover:bg-accent"
                      >
                        Edit
                      </Link>
                      <button
                        onClick={() => remove(t.id, t.title)}
                        className="px-2.5 py-1 text-xs rounded border border-destructive/30 text-destructive hover:bg-destructive/10"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </>
      )}
    </AdminShell>
  );
}
