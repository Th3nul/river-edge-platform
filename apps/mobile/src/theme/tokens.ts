import { palette } from "@river-edge/design-tokens";

export const colors = {
  primary: palette.forest, pressed: palette.pine, active: palette.river,
  soft: palette.mist, background: palette.canvas, surface: palette.white,
  foreground: palette.ink, secondary: palette.slate, border: palette.line,
  onPrimary: palette.white, disabled: palette.slate, disabledSurface: palette.line,
  focus: "#006861", success: "#146442", warning: "#854B08",
  error: "#AA2828", info: "#245D89", overlay: "rgba(12,32,28,0.46)",
} as const;

export const fonts = {
  body: "GeistRegular", medium: "GeistMedium", heading: "GeistSemiBold", number: "GeistMono",
} as const;
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
export const radius = { control: 10, panel: 16, sheet: 22 };
export const layout = { target: 48, icon: 22, content: 640, bar: 720 };
export const motion = { press: 100 };
export const elevation = { boxShadow: "0 2px 6px rgba(22,61,53,0.05)" };
