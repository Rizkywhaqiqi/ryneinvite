import type { Manifest } from "./manifest";
import ivory from "./flagship/ivory-garden.json";
import puspa from "./flagship/puspa-agung.json";
import camp from "./flagship/aurora-campfire.json";
import film from "./flagship/aurora-afterglow.json";
import world from "./flagship/melati-little-world.json";

/** Published launch designs use separate IDs so existing orders and Studio revisions are untouched. */
export const flagshipSlugs = {
  essential: "ivory-garden",
  alive: "puspa-agung",
  story: "enchanted-journey",
  beyond: "the-secret-manor",
  infinity: "pulau-melati",
} as const;

export const flagships = [ivory, puspa, camp, film, world] as Manifest[];
