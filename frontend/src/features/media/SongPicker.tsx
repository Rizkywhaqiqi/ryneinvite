import { useState } from "react";
import type { InvitationContent } from "@/types";
import { song, useSong } from "./songs";
type Music = InvitationContent["music"];
export function SongPicker({
  allow,
  music,
  change,
}: {
  allow: boolean;
  music: Music;
  change: (m: Music) => void;
}) {
  const [message, set] = useState("");
  const [busy, wait] = useState(false);
  const src = useSong(music.url);
  async function upload(file: File) {
    if (
      !allow ||
      !file.size ||
      file.size > 5242880 ||
      file.type !== "audio/mpeg"
    )
      return set("Pilih MP3 hingga 5 MB.");
    wait(true);
    let ctx: AudioContext | undefined;
    try {
      ctx = new AudioContext();
      await ctx.decodeAudioData(await file.slice(0, 131072).arrayBuffer());
      const url = "song:" + crypto.randomUUID();
      await song(url, file);
      change({ enabled: true, url, title: file.name });
      set("Lagu disimpan di browser ini.");
    } catch {
      set("Gagal menyimpan. Periksa berkas MP3 dan ruang penyimpanan.");
    } finally {
      wait(false);
      void ctx?.close();
    }
  }
  return (
    <div className="space-y-3 text-sm">
      <p className="break-all">
        {src.startsWith("blob:") ? music.title : "Taman Senja · Musik bawaan"}
      </p>
      <audio controls preload="none" src={src} className="w-full" />
      {allow ? (
        <label className="block">
          Unggah lagu sendiri · MP3 hingga 5 MB
          <input
            disabled={busy}
            type="file"
            accept="audio/mpeg"
            className="block w-full py-3"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) void upload(file);
            }}
          />
          Gunakan lagu yang boleh Anda bagikan. Dalam demo, lagu hanya tersimpan
          di browser ini.
        </label>
      ) : (
        <p>Mulai Alive, Anda bisa mengunggah lagu sendiri.</p>
      )}
      {music.url && (
        <button
          type="button"
          className="underline"
          onClick={() => {
            change({ ...music, url: "", title: "" });
            set("");
          }}
        >
          Gunakan musik bawaan
        </button>
      )}
      <p role="status">{message}</p>
    </div>
  );
}
