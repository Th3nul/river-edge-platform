import { Tabs } from "expo-router/js-tabs";
import { useEffect, useState } from "react";
import { AccessibilityInfo } from "react-native";
import { WorkspaceBar } from "../../components/navigation/WorkspaceBar";
import { tabs } from "../../config/navigation";

export default function WorkspaceLayout() {
  const [reduced, setReduced] = useState(true);
  useEffect(() => {
    let pending = true;
    const subscription = AccessibilityInfo.addEventListener("reduceMotionChanged", value => {
      pending = false;
      setReduced(value);
    });
    void AccessibilityInfo.isReduceMotionEnabled().then(
      value => { if (pending) setReduced(value); },
      () => { if (pending) setReduced(true); },
    );
    return () => { pending = false; subscription.remove(); };
  }, []);

  return <Tabs backBehavior="history" screenOptions={{ headerShown: false, animation: reduced ? "none" : "fade" }}
    tabBar={props => <WorkspaceBar {...props} reduced={reduced} />}>
    {tabs.map(tab => <Tabs.Screen key={tab.name} name={tab.name} options={{ title: tab.label }} />)}
  </Tabs>;
}
