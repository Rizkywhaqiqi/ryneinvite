import type { Layer } from "./models";
import type { InvitationContent } from "@/types";
import { destinations, type Destination } from "../invitation-runtime/sections";
export function LayerControls({
  value,
  change,
  effects = true,
}: {
  value: Omit<Layer, "asset">;
  change: (x: Partial<Layer>) => void;
  effects?: boolean;
}) {
  return (
    <div className="grid grid-cols-2 gap-3 text-xs">
      {(
        [
          ["focus", "Posisi", 0, 100],
          ["zoom", "Perbesar", 100, 200],
          ["blur", "Buram", 0, 16],
          ["glare", "Kilau", 0, 50],
        ] as const
      ).map(([key, label, min, max]) =>
        !effects && (key === "blur" || key === "glare") ? null : (
          <label key={key}>
            {label} · {value[key]}
            {key === "blur" ? " px" : "%"}
            <input
              type="range"
              className="mt-1 block w-full accent-olive"
              min={min}
              max={max}
              value={value[key]}
              onChange={(e) => change({ [key]: e.target.valueAsNumber })}
            />
          </label>
        ),
      )}
    </div>
  );
}

export function CustomerBackground({
  content,
  section,
  onChange,
}: {
  content: InvitationContent;
  section: string;
  onChange: (key: string, value: unknown) => void;
}) {
  if (!Object.hasOwn(destinations, section)) return null;
  const key = section as Destination;
  const current = content.backgrounds?.[key];
  function update(
    source: "cover" | number | undefined,
    patch: Partial<Layer> = {},
  ) {
    const next = { ...content.backgrounds };
    if (source === undefined) delete next[key];
    else
      next[key] = {
        focus: 50,
        zoom: 100,
        blur: 3,
        glare: 10,
        ...current,
        ...patch,
        source,
      };
    onChange("backgrounds", next);
  }
  return (
    <details className="space-y-3 rounded-lg border p-3 text-sm">
      <summary className="cursor-pointer">
        Latar bagian · {destinations[key]}
      </summary>
      <label className="block">
        Gunakan gambar
        <select
          className="mt-2 block w-full border bg-background p-2"
          value={current?.source ?? ""}
          onChange={(e) =>
            update(
              e.target.value === ""
                ? undefined
                : e.target.value === "cover"
                  ? "cover"
                  : Number(e.target.value),
            )
          }
        >
          <option value="">Ikuti desain</option>
          <option value="cover">Sampul</option>
          {!content.hiddenSections.includes("gallery") &&
            content.sectionsOrder.includes("gallery") &&
            content.gallery.map((_, i) => (
              <option key={i} value={i}>
                Galeri · foto {i + 1}
              </option>
            ))}
        </select>
      </label>
      {current && (
        <LayerControls
          value={current}
          change={(patch) => update(current.source, patch)}
        />
      )}
      <p className="text-xs text-muted-foreground">
        Foto mengikuti urutan galeri yang terlihat oleh tamu. Jika foto hilang,
        latar kembali ke desain.
      </p>
    </details>
  );
}
