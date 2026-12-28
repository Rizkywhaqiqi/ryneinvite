import qr from "qrcode-generator";
import { read } from "./rules";
export default function GuestPass({
  id,
  token,
}: {
  id: string;
  token: string;
}) {
  const seats = read<Record<string, number>>("passes:" + id, {})[token];
  if (!Number.isSafeInteger(seats) || seats < 1) return null;
  const code = qr(0, "M");
  code.addData(token);
  code.make();
  const url = code.createDataURL(7);
  return (
    <section className="mx-auto max-w-sm p-6 text-center">
      <h2 className="font-heading text-2xl">QR kehadiran Anda</h2>
      <p className="my-3 text-sm">
        Tunjukkan kepada penerima tamu. Berlaku untuk {seats} orang.
      </p>
      <a className="underline" href={url} download="QR-tamu.gif">
        <img alt="QR kehadiran" className="mx-auto mb-3" src={url} />
        Simpan QR
      </a>
    </section>
  );
}
