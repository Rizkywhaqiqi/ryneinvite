import { useEffect, useState } from "react";

// Theme for application dashboards only — public invitations keep their own palette.
const KEY = "ryneinvite_theme";

export function useTheme() {
  const [theme, setTheme] = useState<"light" | "dark">(() =>
    (localStorage.getItem(KEY) as "light" | "dark") || "light",
  );
  useEffect(() => {
    localStorage.setItem(KEY, theme);
  }, [theme]);
  return { theme, toggle: () => setTheme((t) => (t === "light" ? "dark" : "light")) };
}
