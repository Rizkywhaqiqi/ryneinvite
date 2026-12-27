import { useState, useEffect, useRef } from "react";
import qr from "qrcode-generator";
import jsQR from "jsqr";
import { read, write } from "./rules";
import { db } from "@/services/mock/store";
import { Button } from "@/components/ui/button";
export default function Checkin({ id }: { id: string }) {
  const list = db.guests.filter((g) => g.invitationId === id);
  const key = "arrival:" + id;
  const [rows, set] = useState(() =>
    read<Record<string, { at: string; n: number }>>(key, {}),
  );
  const [search, find] = useState(""),
    [choice, pick] = useState(""),
    [message, say] = useState(""),
    [camera, start] = useState(false),
    [n, count] = useState(1);
  const video = useRef<HTMLVideoElement>(null);
  const guest = list.find((g) => g.token === choice);
  const code = qr(0, "M");
  code.addData(choice || "-");
  code.make();
  useEffect(() => {
    if (!camera) return;
    let stop = false,
      stream: MediaStream | undefined,
      timer = 0;
    const canvas = document.createElement("canvas");
    canvas.width = 480;
    canvas.height = 360;
    const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
    async function open() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
        });
        if (stop || !video.current) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        video.current.srcObject = stream;
        await video.current.play();
        if (stop) return;
        timer = window.setInterval(() => {
          if (!video.current) return;
          ctx.drawImage(video.current, 0, 0, 480, 360);
          const result = jsQR(ctx.getImageData(0, 0, 480, 360).data, 480, 360);
          if (result) {
            pick(result.data);
            say(
              db.guests.some(
                (g) => g.invitationId === id && g.token === result.data,
              )
                ? ""
                : "QR tidak dikenal",
            );
            start(false);
          }
        }, 350);
      } catch {
        if (!stop) {
          say("Kamera tidak tersedia. Cari nama secara manual.");
          start(false);
        }
      }
    }
    void open();
    return () => {
      stop = true;
      clearInterval(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [camera, id]);
  return (
    <div className="grid gap-3 border-t py-4">
      <h3>
        Meja penerima · {Object.values(rows).reduce((s, r) => s + r.n, 0)} orang
        hadir
      </h3>
      <Button onClick={() => start(!camera)}>
        {camera ? "Matikan kamera" : "Pindai QR tamu"}
      </Button>
      {camera && (
        <video muted playsInline ref={video} className="w-full max-w-sm" />
      )}
      <input
        className="rounded border bg-background p-2"
        placeholder="Cari nama tamu"
        value={search}
        onChange={(e) => find(e.target.value)}
      />
      <div className="max-h-48 overflow-auto">
        {list
          .filter((g) => g.name.toLowerCase().includes(search.toLowerCase()))
          .map((g) => (
            <button
              className="block w-full border-b py-2 text-left"
              key={g.id}
              onClick={() => {
                pick(g.token);
                say("");
                count(1);
              }}
            >
              {g.name}{" "}
              {rows[g.id] &&
                "· " +
                  rows[g.id].n +
                  " orang · " +
                  new Date(rows[g.id].at).toLocaleString("id-ID")}
            </button>
          ))}
      </div>
      {guest && (
        <>
          <strong>{guest.name}</strong>
          <a href={code.createDataURL(6)} download="QR-tamu.gif">
            <img alt="Unduh QR tamu" src={code.createDataURL(6)} />
            Unduh QR tamu
          </a>
          <label>
            Jumlah termasuk pendamping{" "}
            <input
              className="w-20 border bg-background"
              type="number"
              min={1}
              max={50}
              value={n}
              onChange={(e) => count(+e.target.value)}
            />
          </label>
          <Button
            disabled={
              !!rows[guest.id] || n < 1 || n > 50 || !Number.isInteger(n)
            }
            onClick={() => {
              const latest = read<typeof rows>(key, {});
              if (!latest[guest.id])
                latest[guest.id] = { n, at: new Date().toISOString() };
              write(key, latest);
              set(latest);
            }}
          >
            {rows[guest.id] ? "Sudah hadir" : "Catat kehadiran"}
          </Button>
        </>
      )}
      <p role="status">{message}</p>
    </div>
  );
}
