import { useEffect, useState } from "react";
import { AppState } from "react-native";
import { colomboDay } from "../lib/calendar";

export function useToday() {
  const [today, setToday] = useState(() => colomboDay(new Date()));
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    function refresh() {
      clearTimeout(timer);
      const now = new Date();
      setToday(colomboDay(now));
      timer = setTimeout(refresh, 60000 - now.getSeconds() * 1000 - now.getMilliseconds());
    }
    refresh();
    const listener = AppState.addEventListener("change", refresh);
    return () => { clearTimeout(timer); listener.remove(); };
  }, []);
  return today;
}
