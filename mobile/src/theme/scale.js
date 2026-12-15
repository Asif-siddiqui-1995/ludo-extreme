// The game screen is designed for a 390 x 844 dp phone. Everything on it is
// multiplied by one scale factor so it keeps the same proportions on small
// phones, large phones and tablets.
export const DESIGN_WIDTH = 390;
export const DESIGN_HEIGHT = 844;

export function screenScale(width, height) {
  const scale = Math.min(width / DESIGN_WIDTH, height / DESIGN_HEIGHT);
  return Math.max(0.7, Math.min(scale, 1.6));
}

// Height of a player panel at scale 1 (padding + avatar + name row + border).
export const PANEL_HEIGHT = 100;
