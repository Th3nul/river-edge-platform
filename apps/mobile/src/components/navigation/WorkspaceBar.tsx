import Animated from "react-native-reanimated";
import type { BottomTabBarProps } from "expo-router/js-tabs";
import { CalendarDays, Ellipsis, House, Plus, Wallet } from "lucide-react-native";
import { Fragment, useEffect, useRef, useState } from "react";
import { Platform, Pressable, View } from "react-native";
import { actions, tabs } from "../../config/navigation";
import { colors, layout, motion, radius, space } from "../../theme/tokens";
import { ActionSheet, focusControl } from "../ui/ActionSheet";
import { IconButton } from "../ui/controls";
import { AppText, Separator } from "../ui/layout";

const icons = { index: House, calendar: CalendarDays, finance: Wallet, more: Ellipsis };

export function WorkspaceBar({ state, emitter, navigateToTab, insets, reduced }: BottomTabBarProps & { reduced: boolean }) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<React.ComponentRef<typeof View>>(null);
  const restore = useRef(false);
  function restoreFocus() {
    if (restore.current) focusControl(trigger.current);
    restore.current = false;
  }
  useEffect(() => {
    // Android doesn't dispatch the iOS Modal onDismiss event.
    if (!open && Platform.OS === "android" && restore.current) {
      const timer = setTimeout(restoreFocus, reduced ? 0 : 350);
      return () => clearTimeout(timer);
    }
  }, [open, reduced]);

  return <View style={{ backgroundColor: colors.surface, paddingBottom: insets.bottom,
    paddingLeft: insets.left, paddingRight: insets.right, borderTopColor: colors.border, borderTopWidth: 1 }}>
    <View accessibilityElementsHidden={open} importantForAccessibility={open ? "no-hide-descendants" : "auto"}
      style={{ width: "100%", alignSelf: "center", maxWidth: layout.bar, flexDirection: "row",
        alignItems: "center", paddingVertical: space.sm }}>
      {tabs.map(({ name, label }) => {
        const route = state.routes.find(item => item.name === name)!;
        const selected = state.routes[state.index].key === route.key;
        const Icon = icons[name];
        const color = selected ? colors.primary : colors.secondary;
        return <Fragment key={name}>
          {name === "finance" && <View style={{ paddingHorizontal: space.xs }}>
            <IconButton label="Quick actions" ref={trigger} variant="primary" onPress={() => { restore.current = false; setOpen(true); }}>
              <Plus color={colors.onPrimary} size={26} />
            </IconButton>
          </View>}
          <Pressable accessibilityRole="tab" accessibilityState={{ selected }} accessibilityLabel={label}
            onPress={() => {
              const event = emitter.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
              if (!selected && !event.defaultPrevented) navigateToTab(route.key);
            }}
            style={({ pressed }) => ({ flex: 1, minHeight: layout.target, alignItems: "center",
              justifyContent: "center", opacity: pressed ? 0.65 : 1, gap: space.xs })}>
            <Animated.View style={{ backgroundColor: selected ? colors.soft : "transparent", borderRadius: radius.control,
              transitionProperty: "backgroundColor", transitionDuration: reduced ? 0 : motion.press,
              paddingVertical: space.xs, paddingHorizontal: space.md }}>
              <Icon size={layout.icon} strokeWidth={selected ? 2.2 : 1.7} color={color} />
            </Animated.View>
            <AppText variant="caption" style={{ textAlign: "center", color }}>{label}</AppText>
          </Pressable>
        </Fragment>;
      })}
    </View>
    <ActionSheet title="Quick actions" visible={open} reduced={reduced} close={() => {
      restore.current = true;
      setOpen(false);
    }} onDismiss={restoreFocus}>
      <AppText style={{ color: colors.secondary }}>These actions are unavailable while the workspace is disconnected.</AppText>
      {actions.map(action => <View key={action} accessible accessibilityState={{ disabled: true }}
        accessibilityLabel={action + ", unavailable"} style={{ gap: space.md }}>
        <Separator />
        <AppText variant="label" style={{ color: colors.disabled }}>{action}</AppText>
      </View>)}
    </ActionSheet>
  </View>;
}
