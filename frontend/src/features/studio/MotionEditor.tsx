import { useEffect, useState } from "react";
import { artwork, upload } from "./manifest";
import { easings, MAX_FRAMES, MAX_TRACKS, motionSlots, neutral, presets, type Frame, type MotionTrack } from "./motion";
import { MotionAsset } from "../invitation-runtime/MotionLayer";

const button = "rounded border px-2 py-1.5 hover:bg-muted disabled:opacity-40";
const input = "block w-full rounded border bg-background p-1.5";
const fields = [
  ["x", "Geser X (%)", -100, 100], ["y", "Geser Y (%)", -100, 100],
  ["scale", "Skala (%)", 20, 180], ["rotate", "Rotasi (°)", -180, 180], ["opacity", "Opasitas (%)", 0, 100],
] as const;
export function MotionEditor({ tracks, change, assets, perform }: {
  tracks: MotionTrack[]; change: (tracks: MotionTrack[]) => void; assets: string[];
  perform: (fn: () => void | Promise<void>) => Promise<void>;
}) {
  const [selected, select] = useState("");
  const [index, setIndex] = useState(0);
  const [time, setTime] = useState(0);
  const [playing, play] = useState(false);
  const t = tracks.find(x => x.id === selected) ?? tracks[0];
  const current = t?.frames[Math.min(index, t.frames.length - 1)];
  const total = t ? t.duration + t.delay : 1;
  useEffect(() => {
    if (!playing || !t) return;
    const start = performance.now() - time;
    let id: number;
    function tick(now: number) {
      const next = now - start;
      if (next >= total) { setTime(total); play(false); return; }
      setTime(next); id = requestAnimationFrame(tick);
    }
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
    // Playback starts at the current playhead, not again after each frame.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, t?.id, total]);
  function choose(id: string) { select(id); setIndex(0); setTime(0); play(false); }
  function patch(x: Partial<MotionTrack>) {
    if (t) change(tracks.map(v => v.id === t.id ? { ...v, ...x } : v));
    play(false);
  }
  function frame(p: Partial<Frame>) {
    if (!t || !current) return;
    patch({frames: t.frames.map((f, i) => i === Math.min(index, t.frames.length - 1) ? { ...f, ...p } : f)});
  }
  function add() {
    const next: MotionTrack = { id: crypto.randomUUID(), slot: "cover", asset: "", left: 15, top: 20, size: 18, duration: 4000, delay: 0, repeat: "loop", easing: "ease-in-out", frames: structuredClone(presets.float) };
    change([...tracks, next]); choose(next.id);
  }
  const range = (key: "left" | "top" | "size" | "duration" | "delay", label: string, min: number, max: number, step = 1) => t && <label key={key}>{label} · {t[key]}<input className="block w-full accent-olive" type="range" min={min} max={max} step={step} value={t[key]} onChange={e => patch({ [key]: e.target.valueAsNumber })}/></label>;
  return <details open className="space-y-3 rounded-lg border p-3" data-testid="motion-studio">
    <summary className="cursor-pointer font-medium">Motion Studio · Essential</summary>
    <p className="text-xs text-muted-foreground">Animasi ornamen di setiap bagian tanpa mengubah informasi atau tombol. Unggah PNG transparan, JPG atau WebP; gerakan tetap saat gambar diganti.</p>
    <div className="flex flex-wrap gap-2">
      <button type="button" className={button} disabled={tracks.length >= MAX_TRACKS} onClick={add}>Tambah animasi</button>
      <span className="self-center text-xs">{tracks.length}/{MAX_TRACKS} layer</span>
    </div>
    <div className="space-y-1" aria-label="Daftar layer animasi">
      {tracks.map((v, i) => <button key={v.id} type="button" aria-pressed={t?.id === v.id} className={button + " block w-full text-left aria-pressed:bg-muted"} onClick={() => choose(v.id)}>{i+1}. {motionSlots[v.slot]} · {(v.duration/1000).toFixed(1)}s · {v.repeat === "loop" ? "Ulang" : "Sekali"}</button>)}
    </div>
    {t && current && <>
      <div className="relative h-48 overflow-hidden rounded-lg border bg-[#eee7da]" aria-label="Preview gerakan terpilih">
        <MotionAsset track={t} time={time} />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={button} onClick={() => { if (time >= total) setTime(0); play(!playing); }}>{playing ? "Jeda" : "Putar"}</button>
        <button type="button" className={button} onClick={() => { play(false); setTime(0); }}>Ulang dari awal</button>
        <span className="text-xs tabular-nums">{(Math.min(time,total)/1000).toFixed(2)} / {(total/1000).toFixed(2)} s</span>
      </div>
      <label className="block text-xs">Playhead<input type="range" className="block w-full accent-olive" min={0} max={total} step={1} value={Math.min(time,total)} onChange={e => { play(false); setTime(e.target.valueAsNumber); }}/></label>
      <label className="block">Bagian animasi<select className={input} value={t.slot} onChange={e => patch({slot: e.target.value as MotionTrack["slot"]})}>{Object.entries(motionSlots).map(([key,label]) => <option key={key} value={key}>{label}</option>)}</select></label>
      <label className="block">Gambar ornamen<select className={input} value={t.asset} onChange={e => patch({asset:e.target.value})}><option value="">Daun bawaan</option>{assets.map(id => <option key={id} value={id}>Aset {id.slice(0,8)}</option>)}</select></label>
      {t.asset && <img className="size-12 object-contain" alt="Ornamen terpilih" src={artwork(t.asset) ?? undefined}/>}
      <label className="block">Unggah ornamen<input className={input} type="file" accept="image/png,image/jpeg,image/webp" onChange={e => { const f=e.target.files?.[0]; if(f) void perform(async()=>patch({asset:await upload(f)})); e.target.value=""; }}/></label>
      <div className="grid grid-cols-2 gap-2 text-xs">{range("left","Posisi X (%)",0,100)}{range("top","Posisi Y (%)",0,100)}{range("size","Ukuran (%)",4,50)}{range("duration","Durasi (ms)",300,20000,100)}{range("delay","Jeda (ms)",0,5000,100)}</div>
      <div className="grid grid-cols-2 gap-2">
        <label>Pengulangan<select className={input} value={t.repeat} onChange={e=>patch({repeat:e.target.value as MotionTrack["repeat"]})}><option value="once">Sekali</option><option value="loop">Terus ulang</option></select></label>
        <label>Easing<select className={input} value={t.easing} onChange={e=>patch({easing:e.target.value as MotionTrack["easing"]})}>{easings.map(e=><option key={e}>{e}</option>)}</select></label>
      </div>
      <div className="flex flex-wrap gap-1">{Object.entries(presets).map(([name,frames])=><button key={name} type="button" className={button} onClick={()=>{patch({frames:structuredClone(frames), ...(name==="enter"?{repeat:"once" as const}:{})});setIndex(0);setTime(0);}}>{{float:"Melayang",sway:"Bergoyang",enter:"Masuk",pulse:"Berdenyut"}[name]}</button>)}</div>
      <div className="relative my-4 h-10 rounded bg-muted" aria-label="Timeline keyframe">
        {t.frames.map((f,i)=><button key={i} type="button" aria-label={"Keyframe "+f.at+"%"} aria-pressed={current===f} className="absolute top-1/2 h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded border bg-background text-xs aria-pressed:bg-foreground aria-pressed:text-background" style={{left: 4+f.at*.92+"%"}} onClick={()=>{setIndex(i);setTime(t.delay+t.duration*f.at/100);play(false);}}>◆</button>)}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={button} disabled={t.frames.length>=MAX_FRAMES} onClick={()=>{const at=Math.max(1,Math.min(99,Math.round((time-t.delay)/t.duration*100)));if(t.frames.some(f=>f.at===at))return; const frames=[...t.frames,{...neutral,at}].sort((a,b)=>a.at-b.at); patch({frames});setIndex(frames.findIndex(f=>f.at===at));}}>Tambah keyframe di playhead</button>
        <button type="button" className={button} disabled={current.at===0||current.at===100} onClick={()=>{patch({frames:t.frames.filter(f=>f!==current)});setIndex(0);}}>Hapus keyframe</button>
      </div>
      <p className="text-xs font-medium">Keyframe {current.at}%</p>
      {current.at !== 0 && current.at !== 100 && <label className="block text-xs">Waktu keyframe (%)<input type="range" className="block w-full accent-olive" min={t.frames[index-1].at+1} max={t.frames[index+1].at-1} value={current.at} onChange={e=>{const at=e.target.valueAsNumber;frame({at});setTime(t.delay+t.duration*at/100);}}/></label>}
      <div className="grid grid-cols-2 gap-2 text-xs">{fields.map(([key,label,min,max])=><label key={key}>{label} · {current[key]}<input type="range" className="block w-full accent-olive" min={min} max={max} value={current[key]} onChange={e=>{frame({[key]:e.target.valueAsNumber});setTime(t.delay+t.duration*current.at/100);}}/></label>)}</div>
      <button type="button" className={button} onClick={()=>{change(tracks.filter(v=>v.id!==t.id));choose("");}}>Hapus layer animasi</button>
    </>}
  </details>;
}
