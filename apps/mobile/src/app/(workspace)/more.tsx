import { View } from "react-native";
import { AppText, Card, Screen, ScreenHeader, SectionHeader, Separator } from "../../components/ui/layout";
import { management } from "../../config/navigation";
import { colors, space } from "../../theme/tokens";

export default function MoreScreen() {
  return <Screen>
    <ScreenHeader title="More" subtitle="These workspace tools are planned and currently unavailable." />
    {Object.entries(management).map(([section, items]) => <View key={section} style={{ gap: space.md }}>
      <SectionHeader>{section}</SectionHeader>
      <Card>
        {items.map((item, index) => <View key={item} style={{ gap: space.md }}>
          {index > 0 && <Separator />}
          <AppText style={{ color: colors.disabled }} accessibilityState={{ disabled: true }}>{item}</AppText>
        </View>)}
      </Card>
    </View>)}
  </Screen>;
}
