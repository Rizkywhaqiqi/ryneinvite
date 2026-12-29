import {useRef} from "react";
import type {InvitationContent} from "@/types";
import {artwork} from "../studio/manifest";
import { filmArt } from "../studio/signature";
import {destinations,type Destination} from "./sections";
import {useWorldMovement} from "./useWorldMovement";
import {cameraOffset,type Direction} from "./worldNavigation";
import WorldAvatar from "./WorldAvatar";
import "./world-navigation.css";

export default function Trail({content,sections,visit,visited}:{content:InvitationContent;sections:Destination[];visit:(k:Destination)=>void;visited:ReadonlySet<string>}) {
  const plane=useRef<HTMLDivElement>(null);
  const scale=2.5;
  const road = content.theme.edition ? 72 : 84;
  const movement=useWorldMovement([8,road],false,plane);
  const [x,y]=movement.position;
  const stops=sections.map((key,i)=>({key,x:8+i*84/Math.max(1,sections.length-1),index:i+1}));
  const near=stops.find(s=>Math.abs(s.x-x)<4);
  function open(key:Destination){movement.stop();visit(key);}
  const dirs:Direction[]=["ArrowLeft","ArrowRight"];
  return <div data-testid="trail-world" className="mb-4">
    <p className="my-2 text-center text-xs">Dekati penanda untuk membuka misi.</p>
    <div className="trail-map" tabIndex={0} aria-label="Peta perjalanan"
      onKeyDown={e=>{if(dirs.includes(e.key as Direction)){e.preventDefault();movement.begin(e.key as Direction);}}}
      onKeyUp={e=>{if(dirs.includes(e.key as Direction)){e.preventDefault();movement.end(e.key as Direction);}}}
      onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))movement.stop();}}
      onClick={e=>{const r=plane.current?.getBoundingClientRect();if(r)movement.tap([Math.max(6,Math.min(94,100*(e.clientX-r.left)/r.width)),road]);}}>
      <div ref={plane} className="trail-plane" data-testid="trail-camera" style={{transform:"translateX("+cameraOffset(x,scale)+"%)"}}>
        <img alt="" src={artwork(content.theme.sceneAssets?.panorama)||filmArt(content.theme, "panorama")}/>
        {stops.map(s=><button key={s.key} type="button" className="trail-marker" data-done={visited.has(s.key)} style={{left:s.x+"%",top:(road-12)+"%"}} aria-label={"Checkpoint "+s.index+" "+destinations[s.key]} onClick={e=>{e.stopPropagation(); if(Math.abs(s.x-x)<4)open(s.key);else movement.tap([s.x,road]);}}>
          <strong>{destinations[s.key]}</strong><span>{visited.has(s.key)?"✓":s.index}</span>
        </button>)}
        <WorldAvatar x={x} y={y} moving={movement.moving} facing={movement.facing}/>
      </div>
    </div>
    <div className="mt-3 flex items-center justify-center gap-3">
      {dirs.map(dir=><button type="button" key={dir} aria-label={dir} className="size-12 touch-none rounded-full border bg-white/80"
        onPointerDown={e=>{if(e.button!==0)return;e.currentTarget.setPointerCapture(e.pointerId);movement.begin(dir);}}
        onPointerUp={()=>movement.end(dir)} onPointerCancel={()=>movement.end(dir)} onLostPointerCapture={()=>movement.end(dir)}
        onClick={e=>{if(e.detail===0)movement.step(dir);}}>{dir==="ArrowLeft"?"←":"→"}</button>)}
      {near && <button type="button" className="min-h-11 rounded-xl bg-[#335d47] px-3 text-white text-sm" onClick={()=>open(near.key)}>Buka {destinations[near.key]}</button>}
    </div>
  </div>
}
