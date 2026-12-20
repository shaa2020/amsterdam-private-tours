import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { uploadMediaFile } from "@/lib/admin-helpers";
import { useSiteBrand } from "@/lib/brand";

const input =
  "w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary";

/** "Meet your driver" on the homepage and About page. Hidden until a photo and text are set. */
export function DriverSettings({ cardClass }: { cardClass: string }) {
  const { refetch } = useSiteBrand();
  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase
      .from("site_settings")
      .select("driver_name, driver_bio, driver_photo_url" as never)
      .eq("id", true)
      .maybeSingle()
      .then(({ data }) => {
        const d = (data ?? {}) as { driver_name?: string; driver_bio?: string; driver_photo_url?: string };
        setName(d.driver_name ?? "");
        setBio(d.driver_bio ?? "");
        setPhoto(d.driver_photo_url ?? null);
      });
  }, []);

  const save = async (patch: Record<string, unknown>, msg: string) => {
    setBusy(true);
    const { error } = await supabase.from("site_settings").upsert({ id: true, ...patch } as never);
    setBusy(false);
    if (error) return toast.error(error.message);
    refetch?.();
    toast.success(msg);
  };

  const onPhoto = async (file: File | null) => {
    setBusy(true);
    try {
      const url = file ? await uploadMediaFile("site", "driver", file) : null;
      setPhoto(url);
      await save({ driver_photo_url: url }, file ? "Photo saved" : "Photo removed");
    } catch (e) {
      toast.error((e as Error).message);
      setBusy(false);
    }
  };

  const live = !!photo && bio.trim().length > 0;

  return (
    <section className={cardClass}>
      <div>
        <p className="text-sm font-semibold text-foreground">Meet your driver</p>
        <p className="text-xs text-muted-foreground">
          A photo and a few lines about you, shown on the homepage and About page. Guests book people they can picture.
          {live ? " It's live on the site." : " It stays hidden until you add a photo and text."}
        </p>
      </div>
      <div className="grid gap-5 sm:grid-cols-[140px_1fr]">
        <div>
          <div className="aspect-[4/5] w-full overflow-hidden rounded-lg border border-border bg-muted">
            {photo ? <img src={photo} alt="" className="h-full w-full object-cover" /> : null}
          </div>
          <label className="mt-2 block cursor-pointer text-center text-xs font-medium text-primary">
            {photo ? "Change photo" : "Upload photo"}
            <input type="file" accept="image/*" className="hidden" disabled={busy} onChange={(e) => onPhoto(e.target.files?.[0] ?? null)} />
          </label>
          {photo && (
            <button type="button" className="mt-1 block w-full text-center text-xs text-muted-foreground" onClick={() => onPhoto(null)}>
              Remove
            </button>
          )}
        </div>
        <div className="space-y-3">
          <input className={input} value={name} onChange={(e) => setName(e.target.value)} placeholder="Your first name, e.g. Shanto" />
          <textarea
            className={`${input} min-h-[120px]`}
            value={bio}
            onChange={(e) => setBio(e.target.value.slice(0, 600))}
            placeholder="3 or 4 sentences: how long you've lived in Holland, what you love showing guests, languages you speak, your car."
          />
          <button
            type="button"
            disabled={busy}
            onClick={() => save({ driver_name: name.trim() || null, driver_bio: bio.trim() || null }, "Saved")}
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50"
          >
            Save
          </button>
        </div>
      </div>
    </section>
  );
}
