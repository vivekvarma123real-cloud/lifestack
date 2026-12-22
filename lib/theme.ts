export type Theme = "light" | "dark";

export function readTheme(): Theme {
  try {
    const saved = localStorage.getItem("ht-theme") || localStorage.getItem("lifestack-theme");
    return saved === "dark" ? "dark" : "light";
  } catch {
    return document.documentElement.classList.contains("dark-theme") ? "dark" : "light";
  }
}

export function applyTheme(theme: Theme) {
  const root = document.documentElement;
  root.classList.toggle("dark-theme", theme === "dark");
  if (theme === "dark") root.removeAttribute("data-theme");
  else root.dataset.theme = "light";
}

export function saveTheme(theme: Theme) {
  applyTheme(theme);
  try {
    localStorage.setItem("ht-theme", theme);
    localStorage.setItem("lifestack-theme", theme);
  } catch {
    // Keep the current page usable when storage is disabled.
  }
}
