import type { Manifest } from "./manifest";
import { scenes, emptyLayer } from "./models";
const entries = [
  ["essential", "Ivory Editorial", "editorial", "#625234"],
  ["alive", "Pawiwahan Agung", "royal", "#915423"],
  ["story", "Aurora Camping", "royal", "#32677a"],
  ["beyond", "Pixel Adventure", "editorial", "#873e4e"],
  ["infinity", "Little World", "sage", "#356551"],
] as const;
export const cinematicBeyond: Manifest = {
  schema: 5,
  masterVersion: "1",
  sceneAssets: {},
  name: "Aurora Lakeside",
  master: "beyond",
  scene: "aurora-film",
  family: "cinematic",
  category: "cat-wedding",
  palette: "royal",
  accent: "#236274",
  motion: "full",
  asset: "",
  titleScale: 100,
  layers: {
    cover: { ...emptyLayer },
    opening: { ...emptyLayer, blur: 4, glare: 15, focus: 25 },
    closing: { ...emptyLayer, blur: 2, glare: 12, focus: 90 },
  },
};
export const masters: Manifest[] = entries.map<Manifest>(
  ([master, name, palette, accent]) => ({
    schema: master === "beyond" ? 4 : 5,
    ...(master === "beyond"
      ? {}
      : { masterVersion: "1" as const, sceneAssets: {} }),
    name,
    master,
    palette,
    accent,
    category: "cat-wedding",
    motion: "full",
    asset: "",
    scene: scenes[master],
    titleScale: 100,
    layers: {
      cover: { ...emptyLayer },
      ...(master === "essential"
        ? {}
        : {
            opening: { ...emptyLayer, blur: 4, glare: 15, focus: 25 },
            closing: { ...emptyLayer, blur: 2, glare: 12, focus: 90 },
          }),
    },
    ...(master === "infinity" || master === "beyond"
      ? {
          family: "game",
          worldTitle: master === "infinity" ? "Pulau Melati" : "Desa Senja",
          start: "schedule",
        }
      : { family: "cinematic" }),
  }),
);

masters.splice(
  masters.findIndex((m) => m.master === "beyond"),
  0,
  cinematicBeyond,
);

// Horizontal checkpoint route shares the Infinity task renderer, no new engine.
export const horizontalMaster: Manifest = {
  schema: 5, masterVersion: "1", sceneAssets: {}, name: "Aurora Trail", master: "infinity",
  scene: "aurora-walk", family: "game", category: "cat-wedding", palette: "sage", accent: "#356551",
  motion: "full", asset: "", titleScale: 100, layers: {cover: {...emptyLayer}}, worldTitle: "Aurora Trail", start: "opening",
};
masters.push(horizontalMaster);
