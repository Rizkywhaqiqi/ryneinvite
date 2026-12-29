import { describe, expect, it } from "vitest";
import { keyframes, neutral, presets, timing, validateMotion, type MotionTrack } from "./motion";
import { validate, type Manifest } from "./manifest";
import { masters } from "./library";

const track: MotionTrack = { id:"leaf", slot:"cover", asset:"", left:12, top:20, size:18, duration:4000, delay:0, repeat:"loop", easing:"ease-in-out", frames:structuredClone(presets.float) };
const available = (id: string) => id === "a".repeat(64);
const manifest = { ...masters[0], schema:6, motionTracks:[track] } as Manifest;
describe("Motion v6",()=>{
  it("accepts all slots and retains backwards compatibility",()=>{
    expect(validate(manifest,available).motionTracks).toEqual([track]);
    for(const m of masters) expect(validate(m,available)).toBe(m);
    expect(validateMotion([{...track,slot:"schedule",asset:"a".repeat(64)}],available)).toHaveLength(1);
  });
  it("rejects other minimum tiers and unknown fields",()=>{
    expect(()=>validate({...manifest,master:"alive"},available)).toThrow();
    expect(()=>validate({...manifest,motionTracks:[{...track,script:"x"} as MotionTrack]},available)).toThrow();
    expect(()=>validateMotion([{...track,slot:"__proto__"}],available)).toThrow();
    expect(()=>validateMotion([{...track,asset:"https://example.org/a.png"}],available)).toThrow();
    expect(()=>validateMotion([{...track,asset:"b".repeat(64)}],available)).toThrow();
  });
  it("rejects invalid timing, bounds, duplicate IDs and malformed shapes",()=>{
    for(const bad of [null,{},[null],[{...track,duration:299}],[{...track,delay:5001}],[{...track,left:Infinity}],[{...track,size:51}],[{...track,easing:"cubic-bezier(1,2,3,4)"}],[track,track],[{...track,frames:[neutral,{...neutral,at:100,opacity:101}]}],[{...track,frames:[{...neutral,at:20},{...neutral,at:100}]}],[{...track,frames:[neutral,{...neutral,at:50},{...neutral,at:50},{...neutral,at:100}]}]]) expect(()=>validateMotion(bad,available)).toThrow();
  });
  it("maps only bounded transforms and timing",()=>{
    expect(keyframes(track)[1]).toEqual({offset:.5,easing:"ease-in-out",transform:"translate(0%, -12%) rotate(6deg) scale(1)",opacity:1});
    expect(timing(track)).toMatchObject({duration:4000,iterations:Infinity,fill:"both"});
    expect(timing({...track,repeat:"once"}).iterations).toBe(1);
  });
});
