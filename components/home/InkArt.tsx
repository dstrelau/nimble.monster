import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

// Adaptations of Daniel F. Walthall's stock art. Each piece ships as two alpha
// masks (line work and silhouette), painted as dark ink on a light paper plate
// in both themes so the line art reads the same on dark backgrounds.
const ART = {
  "goblin-shaman": { width: 619, height: 900, label: "Goblin shaman" },
  "orc-warrior": { width: 574, height: 900, label: "Orc warrior" },
  "skeleton-warrior": { width: 628, height: 900, label: "Skeleton warrior" },
  torch: { width: 131, height: 420, label: "Torch" },
  "tied-scroll": { width: 506, height: 540, label: "Tied scroll" },
  "book-stack": { width: 540, height: 448, label: "Stack of spellbooks" },
  "ink-flask": { width: 352, height: 420, label: "Ink flask" },
  potion: { width: 225, height: 420, label: "Potion" },
  "spellbook-open": { width: 420, height: 288, label: "Open spellbook" },
  "war-banner": { width: 196, height: 420, label: "War banner" },
  scroll: { width: 204, height: 420, label: "Scroll" },
  pickaxe: { width: 362, height: 420, label: "Pickaxe" },
  sword: { width: 230, height: 420, label: "Sword" },
  shield: { width: 322, height: 420, label: "Shield" },
  axe: { width: 218, height: 420, label: "Axe" },
  bow: { width: 272, height: 420, label: "Bow" },
  staff: { width: 79, height: 420, label: "Staff" },
  mace: { width: 178, height: 420, label: "Mace" },
  "gelatinous-cube": { width: 260, height: 288, label: "Gelatinous cube" },
  "floating-eye": {
    width: 781,
    height: 1000,
    label: "Floating eye",
    src: "/monstery-monday/floating-eye",
  },
} as const;

export type InkArtName = keyof typeof ART;

interface InkArtProps {
  name: InkArtName;
  decorative?: boolean;
  className?: string;
}

function maskUrl(name: InkArtName, layer: "fill" | "ink") {
  const art = ART[name];
  const src = "src" in art ? art.src : `/field-guide-art/${name}`;
  return `${src}-${layer}.webp`;
}

/**
 * Both mask files for one piece. CSS masks load late and in CORS mode, so a
 * preload for them needs crossOrigin="anonymous" to be reused.
 */
export function inkArtMaskUrls(name: InkArtName) {
  return [maskUrl(name, "fill"), maskUrl(name, "ink")];
}

function mask(name: InkArtName, layer: "ink" | "fill"): CSSProperties {
  const url = `url(${maskUrl(name, layer)})`;
  return {
    maskImage: url,
    WebkitMaskImage: url,
    maskSize: "contain",
    WebkitMaskSize: "contain",
    maskRepeat: "no-repeat",
    WebkitMaskRepeat: "no-repeat",
    maskPosition: "center bottom",
    WebkitMaskPosition: "center bottom",
  };
}

export function InkArt({ name, decorative, className }: InkArtProps) {
  const { width, height, label } = ART[name];
  return (
    <div
      {...(decorative
        ? { "aria-hidden": true }
        : { role: "img", "aria-label": `${label} illustration` })}
      className={cn("relative", className)}
      style={{ aspectRatio: `${width} / ${height}` }}
    >
      <div
        className="absolute inset-0 bg-[#fffdf8]"
        style={mask(name, "fill")}
      />
      <div
        className="absolute inset-0 bg-[#241f18]"
        style={mask(name, "ink")}
      />
    </div>
  );
}
