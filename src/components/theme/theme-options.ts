import { MonitorIcon, MoonIcon, SunIcon, type LucideIcon } from "lucide-react";
import type { ThemeChoice } from "@/config/theme";

/** The choices, for Settings → Profile and the account menu. */
export const THEME_OPTIONS: { value: ThemeChoice; label: string; icon: LucideIcon }[] = [
  { value: "light", label: "Light", icon: SunIcon },
  { value: "dark", label: "Dark", icon: MoonIcon },
  { value: "system", label: "System", icon: MonitorIcon },
];
