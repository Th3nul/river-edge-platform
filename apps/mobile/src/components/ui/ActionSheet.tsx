import { useRef, type PropsWithChildren } from "react";
import { AccessibilityInfo, Modal, Pressable, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { X } from "lucide-react-native";
import { colors, layout, radius, space } from "../../theme/tokens";
import { IconButton } from "./controls";
import { SectionHeader } from "./layout";

export function focusControl(element: React.ComponentRef<typeof View> | null) {
  if (element) AccessibilityInfo.sendAccessibilityEvent(element, "focus");
}

type SheetProps = PropsWithChildren<{
  title: string;
  visible: boolean;
  reduced: boolean;
  close: () => void;
  onDismiss: () => void;
}>;

export function ActionSheet({ title, visible, close, reduced, onDismiss, children }: SheetProps) {
  const dismiss = useRef<React.ComponentRef<typeof View>>(null);
  return <Modal transparent visible={visible} animationType={reduced ? "none" : "fade"}
    onRequestClose={close} onShow={() => focusControl(dismiss.current)} onDismiss={onDismiss}>
    <SafeAreaView edges={["left", "right", "top"]} style={{ flex: 1, justifyContent: "flex-end", backgroundColor: colors.overlay }}>
      <Pressable testID="sheet-backdrop" accessible={false} onPress={close} style={{ position: "absolute", inset: 0 }} />
      <SafeAreaView edges={["bottom"]} accessibilityViewIsModal onAccessibilityEscape={close} style={{
        backgroundColor: colors.surface, width: "100%", maxWidth: layout.content,
        maxHeight: "95%", alignSelf: "center", borderTopLeftRadius: radius.sheet,
        borderTopRightRadius: radius.sheet, paddingHorizontal: space.xl, paddingVertical: space.lg,
      }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <SectionHeader>{title}</SectionHeader>
          <IconButton ref={dismiss} onAccessibilityEscape={close} label={"Close " + title} onPress={close}><X color={colors.primary} /></IconButton>
        </View>
        <ScrollView contentContainerStyle={{ gap: space.md }}>{children}</ScrollView>
      </SafeAreaView>
    </SafeAreaView>
  </Modal>;
}
