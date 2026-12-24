import { Geist_500Medium } from "@expo-google-fonts/geist/500Medium";
import { GeistMono_400Regular } from "@expo-google-fonts/geist-mono/400Regular";
import { Geist_400Regular } from "@expo-google-fonts/geist/400Regular";
import { Geist_600SemiBold } from "@expo-google-fonts/geist/600SemiBold";
import { useFonts } from "expo-font";
import { Slot } from "expo-router";
import { StatusBar } from "expo-status-bar";
import "../config/environment";

export default function RootLayout() {
  const [loaded, error] = useFonts({
    GeistMedium: Geist_500Medium,
    GeistMono: GeistMono_400Regular,
    GeistRegular: Geist_400Regular,
    GeistSemiBold: Geist_600SemiBold,
  });

  if (!loaded && !error) return null;

  return (
    <>
      <StatusBar style="dark" />
      <Slot />
    </>
  );
}
