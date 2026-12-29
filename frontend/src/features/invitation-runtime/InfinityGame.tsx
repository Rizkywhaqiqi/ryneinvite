import { lazy, Suspense, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Check, Map, X, BookOpen } from "lucide-react-upstream";
import type { InvitationContent } from "@/types";
import { destinations, type Destination } from "./sections";
import "./infinity-game.css";

const Garden = lazy(() => import("./Garden"));
const Trail = lazy(() => import("./Trail"));
type Task = Destination | "guest-pass";
type Props = {
  content: InvitationContent;
  sections: Destination[];
  renderSection: (key: Destination) => ReactNode;
  guestPass?: ReactNode;
};

export default function InfinityGame({content, sections, renderSection, guestPass}: Props) {
  const [direct, setDirect] = useState(false);
  const [selected, setSelected] = useState<Task | null>(null);
  const [visited, setVisited] = useState<ReadonlySet<Task>>(() => new Set());
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const world = useRef<HTMLDivElement>(null);
  const tasks: Task[] = [...sections, ...(guestPass ? ["guest-pass" as const] : [])];
  const current = selected && tasks.includes(selected) ? selected : null;
  const title = (key: Task) => key === "guest-pass" ? "Guest Pass QR" : destinations[key];
  const horizontal = content.theme.scene === "aurora-walk";
  const completed = tasks.filter(key => visited.has(key)).length;
  function visit(key: Task) {
    if (!tasks.includes(key)) return;
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setVisited(old => new Set([...old, key]));
    setSelected(key);
  }
  function dismiss() {
    setSelected(null);
    requestAnimationFrame(() => {
      const target = opener.current;
      if (target?.isConnected && !target.closest("dialog")) target.focus({preventScroll:true});
      else world.current?.focus({preventScroll:true});
    });
  }
  function toggleRead() {
    setSelected(null);
    setDirect(value => !value);
  }
  // One instance of each form is retained. Native modal behavior traps focus,
  // prevents taps behind the task and pauses movement through world blur.
  useLayoutEffect(() => {
    const node = dialog.current;
    if (!node) return;
    if (node.open) node.close();
    if (direct) node.show();
    else if (current) node.showModal();
  }, [direct, current]);
  return <div data-testid="game-world" data-world-mode={horizontal ? "side-scroll" : "open-world"} className="infinity-world">
    <div ref={world} tabIndex={-1} className="infinity-play" hidden={direct}>
      <header className="infinity-top">
        <div><p>{content.theme.worldTitle ?? "Petualangan undangan"}</p><h2 data-testid="inv-title">{content.cover.title}</h2></div>
        <button type="button" onClick={toggleRead} className="infinity-read"><BookOpen size={16}/> Lewati interaksi</button>
      </header>
      <div className="infinity-progress">
        <span>Task dibuka</span><strong data-testid="task-progress">{completed}/{tasks.length}</strong>
        <progress max={Math.max(1,tasks.length)} value={completed} aria-label="Task dibuka"/>
      </div>
      <Suspense fallback={<p role="status">Menyiapkan dunia…</p>}>
        {horizontal
          ? <Trail content={content} sections={sections} visit={visit} visited={visited}/>
          : <Garden content={content} sections={sections} visit={visit} visited={visited}/>}
      </Suspense>
      <details className="infinity-task-list" open>
        <summary><Map size={18}/> Daftar task <span>{completed}/{tasks.length}</span></summary>
        <nav aria-label="Daftar task undangan">
          {tasks.map(key => <button key={key} type="button" data-testid={"visit-"+key} onClick={()=>visit(key)}>
            <span>{title(key)}</span>{visited.has(key) && <Check size={16} aria-label="Sudah dibuka"/>}
          </button>)}
        </nav>
      </details>
      {guestPass && <button type="button" className="infinity-pass" onClick={() => visit("guest-pass")}>Buka Guest Pass QR</button>}
    </div>
    {direct && <button type="button" className="infinity-return" onClick={toggleRead}>Kembali ke permainan</button>}
    <dialog ref={dialog} className={direct ? "infinity-dialog infinity-direct" : "infinity-dialog"}
      aria-label={direct ? "Isi undangan" : current ? title(current) : "Task undangan"}
      onCancel={e=>{e.preventDefault(); if(!direct)dismiss();}}
      onClick={e=>{if(e.target===e.currentTarget && !direct)dismiss();}}>
      <div className="infinity-dialog-body">
        {!direct && current && <div className="infinity-dialog-bar">
          <span>Task · {tasks.indexOf(current)+1}/{tasks.length}</span>
          <button type="button" autoFocus onClick={dismiss} aria-label="Tutup task"><X size={21}/></button>
        </div>}
        {tasks.map(key => <div key={key} hidden={!direct && current!==key}>
          {(direct || current === key || key === "rsvp" || key === "guestbook") &&
            (key === "guest-pass" ? guestPass : renderSection(key))}
        </div>)}
        {!direct && <div className="infinity-dialog-footer">
          <button type="button" onClick={dismiss}>Kembali ke dunia</button>
        </div>}
      </div>
    </dialog>
  </div>;
}
