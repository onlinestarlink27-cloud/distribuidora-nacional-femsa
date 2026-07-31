import { useEffect, useState } from "react";

export type PanelTheme = "pink" | "blue" | "purple";

const KEY = "panel-theme";
const THEMES: { id: PanelTheme; label: string }[] = [
  { id: "pink", label: "Neon Pink" },
  { id: "blue", label: "Neon Blue" },
  { id: "purple", label: "Neon Purple" },
];

export function usePanelTheme() {
  const [theme, setTheme] = useState<PanelTheme>(() => {
    const saved = typeof localStorage !== "undefined" ? localStorage.getItem(KEY) : null;
    return saved === "pink" || saved === "blue" || saved === "purple" ? saved : "pink";
  });

  useEffect(() => {
    try {
      localStorage.setItem(KEY, theme);
    } catch {
      /* ignore */
    }
  }, [theme]);

  return { theme, setTheme, themeClass: `theme-${theme}` };
}

export function PanelThemeSwitch({
  theme,
  onChange,
}: {
  theme: PanelTheme;
  onChange: (t: PanelTheme) => void;
}) {
  return (
    <div className="panel-theme-switch" role="group" aria-label="Paleta de cores">
      {THEMES.map((t) => (
        <button
          key={t.id}
          type="button"
          title={t.label}
          aria-label={t.label}
          aria-pressed={theme === t.id}
          data-active={theme === t.id}
          onClick={() => onChange(t.id)}
          className={`panel-theme-dot t-${t.id}`}
        />
      ))}
    </div>
  );
}
