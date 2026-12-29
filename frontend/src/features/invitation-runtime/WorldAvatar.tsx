import type {Direction} from "./worldNavigation";
export default function WorldAvatar({x,y,moving,facing}:{x:number;y:number;moving:boolean;facing:Direction}) {return (
          <svg
            aria-hidden="true"
            viewBox="0 0 32 42"
            className="world-avatar pointer-events-none absolute z-10 w-8"
            data-moving={moving}
            data-facing={facing}
            data-x={x.toFixed(3)} data-y={y.toFixed(3)}
            data-testid="world-character"
            style={{ left: x + "%", top: y + "%" }}
          >
            <ellipse cx="16" cy="36" rx="12" ry="4" fill="#33483b66" />
            <path
              d="M10 35V24H22V35"
              fill="none"
              stroke="#44342d"
              strokeWidth="5"
            />
            <path d="M12 14H20L28 30H4Z" fill="#fff9db" stroke="#9f5e45" />
            <circle cx="16" cy="12" r="10" fill="#ffcea0" />
            <path d="M5 15Q0 -3 19 1Q30 2 27 17L18 8Z" fill="#54392d" />
            <path d="M13 13v3m7 -3v3" stroke="#41302a" strokeWidth="2" />
          </svg>
);}
