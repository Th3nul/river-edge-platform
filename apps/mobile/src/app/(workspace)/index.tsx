import { View } from "react-native";
import { RiverScene } from "../../components/RiverScene";
import { AppText, EmptyState, Screen, ScreenHeader, Separator } from "../../components/ui/layout";
import { useToday } from "../../hooks/useToday";
import { label } from "../../lib/calendar";
import { colors, radius, space } from "../../theme/tokens";

export default function WorkspaceScreen() {
  const today = useToday();
  return <Screen>
    <View style={{ flexDirection: "row", alignItems: "center", gap: space.md }}>
      <View aria-hidden style={{ width: 44, height: 44, borderRadius: radius.control,
        alignItems: "center", justifyContent: "center", backgroundColor: colors.primary }}>
        <AppText allowFontScaling={false} variant="section" style={{ color: colors.onPrimary }}>RE</AppText>
      </View>
      <AppText variant="section" style={{ color: colors.primary }}>River Edge Bungalow</AppText>
    </View>
    <Separator />
    <ScreenHeader title="Today" subtitle={label(today)} />
    <EmptyState title="Workspace disconnected"
      description="Reservations and payments are unavailable. You can still browse dates in Calendar.">
      <RiverScene />
    </EmptyState>
  </Screen>;
}
