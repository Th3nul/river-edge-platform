import { View } from "react-native";
import { AppText, Card, Screen, ScreenHeader, SectionHeader, Separator } from "../../components/ui/layout";
import { colors, space } from "../../theme/tokens";

export default function FinanceScreen() {
  return <Screen>
    <ScreenHeader title="Finance" subtitle="Financial records are unavailable while the workspace is disconnected." />
    <Card>
      <SectionHeader>Financial summary</SectionHeader>
      <AppText style={{ color: colors.secondary }}>Income, expenses and outstanding payments require a connection to the workspace.</AppText>
    </Card>
    <Separator />
    <View style={{ gap: space.sm }}>
      <SectionHeader>Recent transactions</SectionHeader>
      <AppText style={{ color: colors.secondary }}>Transaction history is unavailable.</AppText>
    </View>
  </Screen>;
}
