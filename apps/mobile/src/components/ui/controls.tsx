import { useState, type ReactNode, type Ref } from "react";
import { Pressable, TextInput, View, type TextInputProps } from "react-native";
import { colors, layout, radius, space } from "../../theme/tokens";
import { AppText } from "./layout";

type Control = {
  label: string;
  onAccessibilityEscape?: () => void;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  variant?: "primary" | "secondary" | "plain";
  ref?: Ref<React.ComponentRef<typeof View>>;
};

export function Button({ label, onPress, onAccessibilityEscape, disabled, loading, variant = "primary", ref, children }: Control & { children?: ReactNode }) {
  const blocked = !!(disabled || loading);
  const primary = variant === "primary";
  const [focused, setFocused] = useState(false);
  return <Pressable ref={ref} onAccessibilityEscape={onAccessibilityEscape} accessibilityRole="button" accessibilityLabel={label}
    accessibilityState={{ disabled: blocked, busy: !!loading }}
    disabled={blocked} onPress={onPress} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
    style={({ pressed }) => ({
      minHeight: layout.target, minWidth: layout.target, alignItems: "center", justifyContent: "center",
      paddingHorizontal: children ? space.sm : space.lg, paddingVertical: space.sm, borderRadius: radius.control,
      outlineWidth: focused ? 2 : 0, outlineColor: colors.focus, outlineOffset: 2,
      backgroundColor: blocked ? colors.disabledSurface : primary ? (pressed ? colors.pressed : colors.primary)
        : pressed ? colors.border : variant === "secondary" ? colors.soft : "transparent",
    })}>
    {loading || !children ? <AppText variant="label" style={{ color: blocked ? colors.disabled : primary ? colors.onPrimary : colors.primary }}>
      {loading ? "Loading..." : label}
    </AppText> : children}
  </Pressable>;
}

export function IconButton({ variant = "plain", ...props }: Control & { children: ReactNode }) {
  return <Button variant={variant} {...props} />;
}

export function Input({ label, error, style, onFocus, onBlur, ...props }: TextInputProps & { label: string; error?: string }) {
  const [focused, setFocused] = useState(false);
  return <View style={{ gap: space.xs }}>
    <AppText variant="label">{label}</AppText>
    <TextInput {...props} accessibilityLabel={error ? label + ". " + error : label}
      accessibilityState={{ disabled: props.editable === false || props.readOnly }}
      onFocus={event => { setFocused(true); onFocus?.(event); }}
      onBlur={event => { setFocused(false); onBlur?.(event); }}
      style={[{ minHeight: layout.target, padding: space.md, fontSize: 16, color: colors.foreground,
        backgroundColor: props.editable === false || props.readOnly ? colors.disabledSurface : colors.surface,
        borderRadius: radius.control, borderWidth: focused ? 2 : 1,
        borderColor: error ? colors.error : focused ? colors.focus : colors.secondary }, style]} />
    {error && <AppText accessibilityRole="alert" style={{ color: colors.error }}>{error}</AppText>}
  </View>;
}
