/** Raw palette only. Applications choose semantic roles and contrast pairs. */
export const palette = {
  forest: "#163D35",
  pine: "#24564B",
  river: "#32685A",
  mist: "#EAF2EF",
  canvas: "#F6F7F8",
  white: "#FFFFFF",
  ink: "#18201E",
  slate: "#596762",
  line: "#E3E8E6",
} as const satisfies Record<string, `#${string}`>;
