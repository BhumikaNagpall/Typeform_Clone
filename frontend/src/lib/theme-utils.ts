import { ThemeConfig, ThemeFontFamily } from "@/types/form";
import React from "react";

export const DEFAULT_THEME: ThemeConfig = {
  name: "Pearl white",
  background_color: "#FFFFFF",
  background_gradient: "",
  background_image_url: "",
  question_color: "#262627",
  answer_color: "#262627",
  button_color: "#262627",
  button_text_color: "#FFFFFF",
  font_family: "Inter",
  button_radius: "4px",
  alignment: "left",
  size: "md",
};

export const THEME_SWATCH_PALETTE = [
  "#86A329",
  "#5CD6C8",
  "#FBCE37",
  "#FA6B05",
  "#379CFB",
  "#D65C99",
  "#521442",
  "#026451",
  "#0487AF",
];

export const THEME_FONT_OPTIONS: ThemeFontFamily[] = [
  "Inter",
  "DM Sans",
  "Georgia",
  "Playfair Display",
  "Roboto Mono",
];

export function resolveFontFamilyCss(font: ThemeFontFamily | string): string {
  switch (font) {
    case "DM Sans":
      return "'DM Sans', 'Inter', system-ui, sans-serif";
    case "Georgia":
      return "Georgia, Cambria, 'Times New Roman', serif";
    case "Playfair Display":
      return "'Playfair Display', Georgia, serif";
    case "Roboto Mono":
      return "'Roboto Mono', ui-monospace, SFMono-Regular, monospace";
    case "Inter":
    default:
      return "'Inter', system-ui, -apple-system, sans-serif";
  }
}

export function getThemeCanvasStyle(theme: ThemeConfig): React.CSSProperties {
  const style: React.CSSProperties = {
    backgroundColor: theme.background_color || "#FFFFFF",
    color: theme.question_color || "#262627",
    fontFamily: resolveFontFamilyCss(theme.font_family),
  };

  if (theme.background_image_url) {
    style.backgroundImage = `linear-gradient(rgba(15, 15, 20, 0.35), rgba(15, 15, 20, 0.35)), url("${theme.background_image_url}")`;
    style.backgroundSize = "cover";
    style.backgroundPosition = "center";
  } else if (theme.background_gradient) {
    style.backgroundImage = theme.background_gradient;
  }

  return style;
}
