import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { horizontalMaster } from "./library";
import { validate, variation } from "./manifest";
import { exportPack, importPack } from "./pack";

describe("Infinity side-scroll template",()=>{
  it("round-trips a declared v5 master without importing scripts or customer details",async()=>{
    const sample=JSON.parse(readFileSync("../docs/template-system/v5/Aurora-Trail.json","utf8"));
    expect(sample).toEqual(horizontalMaster);
    expect(validate(sample)).toBe(sample);
    expect(await importPack(new File([await exportPack(sample)],"trail.zip"))).toEqual(sample);
    expect(variation(sample,1).tier).toBe("infinity");
    expect(variation(sample,1).defaultContent.theme?.scene).toBe("aurora-walk");
    expect(()=>validate({...sample,master:"beyond"})).toThrow();
    expect(()=>validate({...sample,layers:{...sample.layers,map:sample.layers.cover}})).toThrow();
  });
});
