import qr from "qrcode-generator";

export default function GuestPass({
  seats,
  token,
}: {
  seats: number;
  token: string;
}) {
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
