import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { type FieldDef, getPath, SECTION_LABELS } from "./schema";
import { ImageField, GalleryField, AudioField } from "@/features/media/MediaFields";

interface Props {
  field: FieldDef;
  root: Record<string, unknown>; // object the path is relative to
  fullContent: Record<string, unknown>;
  onChange: (path: string, value: unknown) => void;
  prefix?: string; // absolute path prefix for repeat children
  photoLimit: number;
}

function validate(field: FieldDef, v: unknown): string {
  if (field.required && (v === "" || v == null)) return `${field.label} wajib diisi.`;
  if (field.max && typeof v === "string" && v.length > field.max) return `Maksimal ${field.max} karakter.`;
  if ((field.type === "url" || field.type === "video") && typeof v === "string" && v && !/^https?:\/\//.test(v)) return "URL harus diawali https://";
  return "";
}

export function FieldRenderer({ field, root, fullContent, onChange, prefix = "", photoLimit }: Props) {
  if (field.showIf && !field.showIf(fullContent)) return null;
  const abs = prefix ? `${prefix}.${field.path}` : field.path;
  const value = getPath(root, field.path);
  const id = `f-${abs.replace(/\./g, "-")}`;
  const testId = `field-${abs.replace(/\./g, "-")}`;
  const err = validate(field, value);
  const set = (v: unknown) => onChange(abs, v);
  const labelEl = <Label htmlFor={id} className="text-xs font-medium">{field.label}{field.required && <span className="text-destructive"> *</span>}</Label>;
  const helpEl = (field.help || err) && <p id={`${id}-help`} className={cn("text-[0.7rem]", err ? "text-destructive" : "text-muted-foreground")} role={err ? "alert" : undefined}>{err || field.help}</p>;

  switch (field.type) {
    case "toggle":
    case "checkbox":
      return (
        <div className="flex items-start gap-2.5">
          <Checkbox id={id} checked={!!value} onCheckedChange={(c) => set(!!c)} data-testid={testId} />
          <div className="space-y-0.5"><Label htmlFor={id} className="text-sm font-normal">{field.label}</Label>{helpEl}</div>
        </div>
      );
    case "textarea":
    case "richtext":
      return <div className="space-y-1.5">{labelEl}<Textarea id={id} rows={field.type === "richtext" ? 4 : 3} value={String(value ?? "")} onChange={(e) => set(e.target.value)} data-testid={testId} aria-describedby={`${id}-help`} />{helpEl}</div>;
    case "number":
      return <div className="space-y-1.5">{labelEl}<Input id={id} type="number" min={0} value={Number(value ?? 0)} onChange={(e) => set(Number(e.target.value))} data-testid={testId} />{helpEl}</div>;
    case "date":
    case "time":
      return <div className="space-y-1.5">{labelEl}<Input id={id} type={field.type} value={String(value ?? "")} onChange={(e) => set(e.target.value)} data-testid={testId} />{helpEl}</div>;
    case "color":
      return (
        <div className="space-y-1.5">{labelEl}
          <div className="flex items-center gap-2">
            <input id={id} type="color" value={String(value ?? "#68765A")} onChange={(e) => set(e.target.value)} className="h-9 w-12 cursor-pointer border border-border bg-transparent" data-testid={testId} />
            <Input value={String(value ?? "")} onChange={(e) => set(e.target.value)} className="h-9 w-28 font-mono text-xs" aria-label={`${field.label} hex`} />
          </div>
        </div>
      );
    case "select":
    case "timezone":
    case "font":
      return (
        <div className="space-y-1.5">{labelEl}
          <Select value={String(value ?? "")} onValueChange={set}>
            <SelectTrigger id={id} className="w-full" data-testid={testId}><SelectValue>{(v) => field.options?.find((o) => o.value === v)?.label ?? (v as string)}</SelectValue></SelectTrigger>
            <SelectContent>{field.options?.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
          </Select>
        </div>
      );
    case "radio":
      return (
        <fieldset className="space-y-1.5"><legend className="text-xs font-medium">{field.label}</legend>
          <div className="flex gap-2">
            {field.options?.map((o) => (
              <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => set(o.value)} data-testid={`${testId}-${o.value}`}
                className={cn("flex-1 border px-3 py-2 text-sm", value === o.value ? "border-olive bg-accent text-accent-foreground" : "border-border")}>{o.label}</button>
            ))}
          </div>
        </fieldset>
      );
    case "multiselect": {
      const arr = (value as string[]) ?? [];
      return (
        <fieldset className="space-y-2"><legend className="text-xs font-medium">{field.label}</legend>
          <div className="flex flex-wrap gap-1.5">
            {field.options?.map((o) => {
              const on = arr.includes(o.value);
              return <button key={o.value} type="button" aria-pressed={on} onClick={() => set(on ? arr.filter((x) => x !== o.value) : [...arr, o.value])} data-testid={`${testId}-${o.value}`}
                className={cn("border px-2 py-1 text-xs", on ? "border-foreground bg-foreground text-background" : "border-border")}>{o.label}</button>;
            })}
          </div>
        </fieldset>
      );
    }
    case "sortable": {
      const arr = ((value as string[]) ?? []).filter((k) => k !== "cover");
      const move = (i: number, d: number) => { const n = [...arr]; const [x] = n.splice(i, 1); n.splice(i + d, 0, x); set(["cover", ...n]); };
      return (
        <div className="space-y-1.5">{labelEl}{helpEl}
          <ol className="divide-y divide-border border border-border" data-testid={testId}>
            {arr.map((k, i) => (
              <li key={k} className="flex items-center justify-between px-3 py-1.5 text-sm">
                <span>{SECTION_LABELS[k] ?? k}</span>
                <span className="flex gap-0.5">
                  <Button type="button" size="icon-xs" variant="ghost" disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Naikkan ${k}`} data-testid={`${testId}-up-${k}`}><ArrowUp className="h-3 w-3" /></Button>
                  <Button type="button" size="icon-xs" variant="ghost" disabled={i === arr.length - 1} onClick={() => move(i, 1)} aria-label={`Turunkan ${k}`} data-testid={`${testId}-down-${k}`}><ArrowDown className="h-3 w-3" /></Button>
                </span>
              </li>
            ))}
          </ol>
        </div>
      );
    }
    case "image":
      return <div className="space-y-1.5">{labelEl}<ImageField value={String(value ?? "")} onChange={set} testId={testId} /></div>;
    case "gallery":
      return <div className="space-y-1.5">{labelEl}<GalleryField value={(value as string[]) ?? []} onChange={set} limit={photoLimit} testId={testId} /></div>;
    case "audio":
      return <div className="space-y-1.5">{labelEl}<AudioField value={String(value ?? "")} onChange={set} testId={testId} /></div>;
    case "repeat": {
      const items = (value as Record<string, unknown>[]) ?? [];
      const move = (i: number, d: number) => { const n = [...items]; const [x] = n.splice(i, 1); n.splice(i + d, 0, x); set(n); };
      return (
        <div className="space-y-2">
          <p className="text-xs font-medium">{field.label}</p>
          {items.map((it, i) => (
            <div key={String(it.id ?? i)} className="space-y-3 border border-border p-3" data-testid={`${testId}-item-${i}`}>
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{field.itemLabel} {i + 1}</p>
                <span className="flex gap-0.5">
                  <Button type="button" size="icon-xs" variant="ghost" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Naikkan"><ArrowUp className="h-3 w-3" /></Button>
                  <Button type="button" size="icon-xs" variant="ghost" disabled={i === items.length - 1} onClick={() => move(i, 1)} aria-label="Turunkan"><ArrowDown className="h-3 w-3" /></Button>
                  <Button type="button" size="icon-xs" variant="ghost" onClick={() => set(items.filter((_, j) => j !== i))} aria-label={`Hapus ${field.itemLabel}`} data-testid={`${testId}-remove-${i}`}><Trash2 className="h-3 w-3 text-destructive" /></Button>
                </span>
              </div>
              {field.fields?.map((f) => <FieldRenderer key={f.path} field={f} root={it} fullContent={fullContent} onChange={onChange} prefix={`${abs}.${i}`} photoLimit={photoLimit} />)}
            </div>
          ))}
          <Button type="button" size="sm" variant="outline" className="w-full" onClick={() => set([...items, field.newItem?.() ?? {}])} data-testid={`${testId}-add`}><Plus className="h-3.5 w-3.5" />Tambah {field.itemLabel?.toLowerCase()}</Button>
        </div>
      );
    }
    default:
      return <div className="space-y-1.5">{labelEl}<Input id={id} type={field.type === "url" || field.type === "video" ? "url" : "text"} value={String(value ?? "")} placeholder={field.placeholder} onChange={(e) => set(e.target.value)} data-testid={testId} aria-invalid={!!err} aria-describedby={`${id}-help`} />{helpEl}</div>;
  }
}
