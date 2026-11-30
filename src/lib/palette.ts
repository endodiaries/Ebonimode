/**
 * The brand's colour-story palette as data, for admin colour pickers (collection colours and
 * hero slide colours). These mirror the tokens in globals.css; the pickers store the hex value
 * in the database, so they need the values themselves rather than CSS variables.
 */
export const STORY_PALETTE: { name: string; hex: string }[] = [
  { name: "Ivory", hex: "#FAF6EF" },
  { name: "Sand", hex: "#EFE6D8" },
  { name: "Marigold", hex: "#F2C21B" },
  { name: "Tangerine", hex: "#EE8720" },
  { name: "Vermilion", hex: "#C23302" },
  { name: "Crimson", hex: "#8E161F" },
  { name: "Blush", hex: "#E9808F" },
  { name: "Aubergine", hex: "#591D2E" },
  { name: "Chestnut", hex: "#782503" },
  { name: "Sage", hex: "#648B53" },
  { name: "Forest", hex: "#1D3714" },
  { name: "Cobalt", hex: "#2F6FD0" },
  { name: "Indigo", hex: "#243B8F" },
];
