export const colors = {
  primary: "#163D35", pressed: "#24564B", active: "#32685A",
  soft: "#EAF2EF", background: "#F6F7F8", surface: "#FFFFFF",
  foreground: "#18201E", secondary: "#596762", border: "#E3E8E6",
  onPrimary: "#FFFFFF", disabled: "#596762", disabledSurface: "#E3E8E6",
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
