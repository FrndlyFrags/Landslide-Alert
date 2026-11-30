// -----------------------------------------------------------------------
// colorUtils.js
// -----------------------------------------------------------------------
// Helper functions for:
// 1. Smooth green-to-red color transitions based on risk percentage
// 2. Formatting rain status (is it raining, rain intensity, icon)
// -----------------------------------------------------------------------

/**
 * Calculates a smooth color transition from green (0% risk) to red (100% risk).
 * Same hue interpolation, retargeted to the bright hazard palette:
 * 0%   = emerald (hsl ~142)
 * 50%  = amber   (hsl ~50)
 * 100% = signal red (hsl 0)
 */
export function getRiskColor(percent) {
  const p = Math.max(0, Math.min(100, percent));

  // Interpolate Hue from 142 (Green) to 0 (Red)
  const hue = Math.round(142 * (1 - p / 100));
  const saturation = 70;
  const lightness = 55;

  return `hsl(${hue}, ${saturation}%, ${lightness}%)`;
}

/**
 * Returns an RGBA string with opacity for glow effects and backgrounds.
 */
export function getRiskColorRgba(percent, opacity = 0.2) {
  const p = Math.max(0, Math.min(100, percent));
  let r, g, b;

  if (p < 50) {
    // Emerald (34,197,94) to amber (234,179,8)
    const factor = p / 50;
    r = Math.round(34 + (234 - 34) * factor);
    g = Math.round(197 + (179 - 197) * factor);
    b = Math.round(94 + (8 - 94) * factor);
  } else {
    // Amber (234,179,8) to signal red (239,68,68)
    const factor = (p - 50) / 50;
    r = Math.round(234 + (239 - 234) * factor);
    g = Math.round(179 + (68 - 179) * factor);
    b = Math.round(8 + (68 - 8) * factor);
  }

  return `rgba(${r}, ${g}, ${b}, ${opacity})`;
}

/**
 * Determines whether it is currently raining at a site and formats the status.
 * Uses Console-theme-aware class names: ok (green), alert-amber, critical (red), cool (blue).
 */
export function getRainStatus(rainfall24h = 0, rainfallNext6h = 0) {
  const currentEstRate = Math.round((rainfall24h / 24 + rainfallNext6h / 6) * 10) / 10;

  if (currentEstRate > 8.0 || rainfall24h > 100) {
    return {
      isRaining: true,
      label: "Heavy Rain",
      detail: `${currentEstRate} mm/h`,
      icon: "🌧️",
      badgeColor: "#EF4444",
      bgClass: "border border-critical/40 bg-critical/10 text-critical",
    };
  } else if (currentEstRate > 2.0 || rainfall24h > 30) {
    return {
      isRaining: true,
      label: "Moderate Rain",
      detail: `${currentEstRate} mm/h`,
      icon: "🌧️",
      badgeColor: "#EAB308",
      bgClass: "border border-alert-amber/40 bg-alert-amber/10 text-alert-amber",
    };
  } else if (currentEstRate > 0.3 || rainfall24h > 5) {
    return {
      isRaining: true,
      label: "Light Rain",
      detail: `${currentEstRate} mm/h`,
      icon: "🌦️",
      badgeColor: "#38BDF8",
      bgClass: "border border-cool/40 bg-cool/10 text-cool",
    };
  } else {
    return {
      isRaining: false,
      label: "No Active Rain",
      detail: "Dry conditions",
      icon: "🌤️",
      badgeColor: "#22C55E",
      bgClass: "border border-line bg-surface/40 text-muted",
    };
  }
}
