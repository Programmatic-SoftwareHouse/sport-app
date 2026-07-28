/**
 * PDF Export Brand System
 * Single source of truth for all PDF styling constants.
 * Mirrors the CSS theme variables in src/index.css.
 */

export const PDF_BRAND = {
  colors: {
    primary: "#00338d",
    secondary: "#da1a2e",
    tertiary: "#002244",
    white: "#ffffff",
    background: "#f0f4fa",
    surface: "#f7faff",
    muted: "#8a9ab7",
    border: "#dde6f2",
    text: {
      dark: "#002244",
      body: "#3d4f6e",
      muted: "#6f7f9f",
      light: "#9aaac4",
    },
    chart: {
      volume: "#00338d",
      intensity: "#da1a2e",
      aerobic: "#1d7ad4",
      strength: "#e53e3e",
      saq: "#d97706",
      recovery: "#059669",
      ballWork: "#1d7ad4",
      drills: "#7c3aed",
      setPieces: "#d97706",
      video: "#0ea5e9",
      positional: "#1d7ad4",
      scenarios: "#7c3aed",
      scrimmage: "#d97706",
      rpe: "#f43f5e",
      iceBath: "#0ea5e9",
    },
  },

  /**
   * A4 portrait rendered at 960px wide.
   * A4 = 210mm × 297mm → ratio 1:1.4143 → 960 × 1358px
   * At html2canvas scale:2 → 1920 × 2716 canvas → jsPDF 210 × 297mm exactly.
   */
  page: {
    width: 960,
    height: 1358,
    paddingX: 48,
    headerHeight: 52,
    footerHeight: 32,
    contentWidth: 864,
  },

  font: 'Inter, ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  axis: { fontSize: 11, fill: "#8898b8" },
  legend: { fontSize: 11 },
} as const;
