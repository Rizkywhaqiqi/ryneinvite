import { createContext } from "react";
import type { MotionSlot } from "../studio/motion";
export type Playhead = {
  read: () => number;
  set: (ms: number) => void;
  subscribe: (fn: () => void) => () => void;
};
export type PreviewControl = {
  slot: MotionSlot;
  playhead: Playhead | undefined;
  length: number;
  selected: string;
  select: (id: string) => void;
  resize: (id: string, size: number) => void;
  move: (id: string, x: number, y: number) => void;
};
export const StudioClock = createContext<PreviewControl | null>(null);
