"use client";

import { useEffect, useState } from "react";
import { CalendarDays } from "lucide-react";

const format = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Colombo",
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
});

export function LocalDate() {
  const [date, setDate] = useState("");
  useEffect(() => {
    const update = () => setDate(format.format(new Date()));
    const timer = setTimeout(update, 0);
    const interval = setInterval(update, 60_000);
    return () => {
      clearTimeout(timer);
      clearInterval(interval);
    };
  }, []);

  return (
    <span className="numeric ml-auto hidden items-center gap-2 text-[0.8125rem] text-secondary md:flex">
      <CalendarDays size={16} aria-hidden />
      <span className="sr-only">Sri Lanka date </span>{date}
    </span>
  );
}
