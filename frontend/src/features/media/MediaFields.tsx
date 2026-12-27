import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

type Props = { value: string; onChange: (v: string) => void; testId: string };
function Media({
  value,
  onChange,
  testId,
  audio = false,
}: Props & { audio?: boolean }) {
  const [file, setFile] = useState<File>();
  const [preview, setPreview] = useState("");
  useEffect(() => {
    if (!file) {
      setPreview("");
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  const src = preview || (/^https?:\/\//i.test(value) ? value : "");
  const name = audio ? "audio" : "foto";
  return (
    <div className="space-y-2">
      <Input
        data-testid={testId}
        aria-label={"URL " + name}
        type="url"
        placeholder="https://"
        value={value}
        onChange={(e) => {
          setFile(undefined);
          onChange(e.target.value);
        }}
      />
      {value && !/^https?:\/\//i.test(value) && (
        <p role="alert">Gunakan alamat HTTP atau HTTPS.</p>
      )}
      <label className="block text-xs">
        Pratinjau lokal saja. Gunakan URL untuk menyimpan {name}.
        <input
          className="mt-2 block w-full"
          type="file"
          accept={audio ? "audio/*" : "image/*"}
          onChange={(e) => {
            setFile(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </label>
      {src &&
        (audio ? (
          <audio className="w-full" controls preload="none" src={src} />
        ) : (
          <img
            className="max-h-44 rounded object-contain"
            src={src}
            alt="Pratinjau foto"
          />
        ))}
      {file && (
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => setFile(undefined)}
        >
          Tutup pratinjau
        </Button>
      )}
    </div>
  );
}
export function ImageField(p: Props) {
  return <Media {...p} />;
}
export function AudioField(p: Props) {
  return <Media {...p} audio />;
}
export function GalleryField({
  value,
  onChange,
  limit,
  testId,
}: {
  value: string[];
  onChange: (v: string[]) => void;
  limit: number;
  testId: string;
}) {
  const [url, setUrl] = useState("");
  return (
    <div className="space-y-3" data-testid={testId}>
      {value.map((src, i) => (
        <div key={i} className="flex items-center justify-between gap-2">
          <img
            className="h-16 w-20 object-cover"
            alt={"Foto " + (i + 1)}
            src={src}
          />
          <Button
            type="button"
            variant="outline"
            onClick={() => onChange(value.filter((_, j) => i !== j))}
          >
            Hapus foto {i + 1}
          </Button>
        </div>
      ))}
      <p>
        {value.length} / {limit} foto
      </p>
      {value.length < limit && (
        <>
          <ImageField value={url} onChange={setUrl} testId={testId + "-url"} />
          <Button
            type="button"
            disabled={!/^https?:\/\//i.test(url) || !URL.canParse(url)}
            onClick={() => {
              onChange([...value, url.trim()]);
              setUrl("");
            }}
          >
            Tambah foto
          </Button>
        </>
      )}
    </div>
  );
}
