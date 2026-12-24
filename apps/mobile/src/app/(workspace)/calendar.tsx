import { ChevronLeft, ChevronRight } from "lucide-react-native";
import { useState } from "react";
import { Pressable, View, useWindowDimensions } from "react-native";
import { Button, IconButton } from "../../components/ui/controls";
import { AppText, Screen, ScreenHeader, Separator } from "../../components/ui/layout";
import { useToday } from "../../hooks/useToday";
import { label, monthGrid, shiftMonth } from "../../lib/calendar";
import { colors, layout, radius, space } from "../../theme/tokens";

export default function CalendarScreen() {
  const today = useToday();
  const [choice, select] = useState<string>();
  const selected = choice ?? today;
  const { fontScale } = useWindowDimensions();
  const [width, setWidth] = useState(layout.content);
  const list = width / 7 < 36 * fontScale;
  const days = monthGrid(selected);

  return <Screen>
    <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between" }}>
      <ScreenHeader title="Calendar" />
      <Button label="Today" variant="secondary" onPress={() => select(undefined)} />
    </View>
    <View onLayout={event => setWidth(event.nativeEvent.layout.width)} style={{ gap: space.sm }}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <IconButton label="Previous month" onPress={() => select(shiftMonth(selected, -1))}>
          <ChevronLeft color={colors.primary} />
        </IconButton>
        <AppText variant="section" accessibilityLiveRegion="polite" style={{ textAlign: "center" }}>
          {label(selected, true)}
        </AppText>
        <IconButton label="Next month" onPress={() => select(shiftMonth(selected, 1))}>
          <ChevronRight color={colors.primary} />
        </IconButton>
      </View>
      {!list && <View aria-hidden style={{ flexDirection: "row" }}>
        {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map(day =>
          <AppText key={day} variant="caption" style={{ flex: 1, textAlign: "center", color: colors.secondary }}>{day}</AppText>)}
      </View>}
      <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
        {days.map((day, index) => {
          if (!day) return list ? null : <View key={index} style={{ width: "14.2857%" }} />;
          const active = day === selected;
          const current = today === day;
          const name = label(day) + (current ? ", today" : "");
          return <Pressable key={day} accessibilityRole="button" accessibilityLabel={name}
            accessibilityState={{ selected: active }} onPress={() => select(day)}
            style={({ pressed }) => ({
              width: list ? "100%" : "14.2857%", minHeight: layout.target, paddingVertical: space.xs,
              alignItems: "center", justifyContent: "center", borderRadius: radius.control,
              backgroundColor: active ? colors.primary : pressed ? colors.soft : "transparent",
              borderWidth: 2, borderColor: current ? colors.active : "transparent",
            })}>
            <AppText variant="label" style={{ color: active ? colors.onPrimary : colors.foreground }}>
              {list ? name : Number(day.slice(-2))}
            </AppText>
            {current && <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: active ? colors.onPrimary : colors.active }} />}
          </Pressable>;
        })}
      </View>
    </View>
    <Separator />
    <View style={{ gap: space.sm }}>
      <AppText variant="section" accessibilityLiveRegion="polite">{label(selected)}</AppText>
      <AppText style={{ color: colors.secondary }}>Reservation and availability data are unavailable for this date.</AppText>
    </View>
  </Screen>;
}
