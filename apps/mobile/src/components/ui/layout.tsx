import { isLoaded } from "expo-font";
import type { PropsWithChildren, ReactNode } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, Text, View, type TextProps } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors, elevation, fonts, layout, radius, space } from "../../theme/tokens";

const typography = {
  title: [30, 38, "heading"], section: [19, 26, "heading"], body: [16, 24, "body"],
  label: [15, 22, "medium"], caption: [12, 17, "medium"], number: [17, 24, "number"],
} as const;

export function AppText({ variant = "body", style, ...props }: TextProps & { variant?: keyof typeof typography }) {
  const [fontSize, lineHeight, family] = typography[variant];
  const fontFamily = fonts[family];
  return <Text {...props} style={[{
    fontSize, lineHeight, color: colors.foreground, flexShrink: 1,
    fontFamily: isLoaded(fontFamily) ? fontFamily : undefined,
    fontWeight: !isLoaded(fontFamily) && family === "heading" ? "600" : undefined,
    fontVariant: variant === "number" ? ["tabular-nums"] : undefined,
  }, style]} />;
}

export function Screen({ children }: PropsWithChildren) {
  return (
    <SafeAreaView edges={["top", "left", "right"]} style={{ flex: 1, backgroundColor: colors.background }}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{
          width: "100%", maxWidth: layout.content, alignSelf: "center",
          paddingHorizontal: space.lg, paddingVertical: space.xl, gap: space.xl,
        }}>
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function ScreenHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return <View style={{ gap: space.xs }}>
    <AppText variant="title" accessibilityRole="header" style={{ letterSpacing: -0.7 }}>{title}</AppText>
    {subtitle && <AppText style={{ color: colors.secondary }}>{subtitle}</AppText>}
  </View>;
}

export function SectionHeader({ children }: { children: string }) {
  return <AppText variant="section" accessibilityRole="header">{children}</AppText>;
}

export function Card({ children }: PropsWithChildren) {
  return <View style={{ backgroundColor: colors.surface, padding: space.lg, gap: space.md,
    borderRadius: radius.panel, borderWidth: 1, borderColor: colors.border, ...elevation }}>{children}</View>;
}

export function Separator() {
  return <View style={{ height: 1, backgroundColor: colors.border }} />;
}

export function Badge({ tone, children }: { tone: "success" | "warning" | "error" | "info"; children: string }) {
  return <AppText variant="caption" style={{ color: colors[tone], alignSelf: "flex-start",
    backgroundColor: colors.surface, borderColor: colors[tone], borderWidth: 1,
    borderRadius: radius.control, paddingHorizontal: space.sm, paddingVertical: space.xs }}>{children}</AppText>;
}

type Message = { title: string; description: string };
export function EmptyState({ title, description, children }: PropsWithChildren<Message>) {
  return <View style={{ paddingVertical: space.xl, alignItems: "center", gap: space.md }}>
    {children}
    <AppText variant="section" accessibilityRole="header" style={{ textAlign: "center" }}>{title}</AppText>
    <AppText style={{ textAlign: "center", color: colors.secondary, maxWidth: 360 }}>{description}</AppText>
  </View>;
}

export function ErrorState({ title, description }: Message) {
  return <View accessibilityRole="alert" accessible accessibilityLabel={title + ". " + description}>
    <AppText variant="section" style={{ color: colors.error }}>{title}</AppText>
    <AppText>{description}</AppText>
  </View>;
}

export function LoadingState({ children }: { children: ReactNode }) {
  return <AppText accessibilityLiveRegion="polite" accessibilityState={{ busy: true }}>{children}</AppText>;
}
