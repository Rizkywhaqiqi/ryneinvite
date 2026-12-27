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
            const input=e.target.files?.[0];if(input&&!audio){
 if(input.size>12000000){alert("Foto maksimal 12 MB");return}
 void createImageBitmap(input).then(async bitmap=>{const scale=Math.min(1,1600/Math.max(bitmap.width,bitmap.height));const canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));canvas.getContext("2d")!.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();canvas.toBlob(b=>{if(b)setFile(new File([b],"foto.webp",{type:b.type}))},"image/webp",0.82)}).catch(()=>alert("Foto tidak dapat dibaca"))
 }else setFile(input);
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
      {file&&!audio&&<a className="block underline" href={preview} download="foto.webp">Unduh foto terkompresi · {Math.ceil(file.size/1024)} KB</a>}{file && (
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
