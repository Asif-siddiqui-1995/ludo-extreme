// One palette for every screen: deep blue backgrounds, navy panels, gold accents.
export const colors = {
  background: '#143A8E',
  backgroundTop: '#2C66D2',
  surface: '#0E2A6B', // panels and cards
  surfaceLight: '#1B3F96', // inputs, unselected options
  border: '#3D63B8',
  gold: '#FFC928',
  primary: '#7C5CFF', // avatar accent
  red: '#F3232C', // the four player colors match the board
  green: '#00A650',
  yellow: '#FFDC00',
  blue: '#1683B2',
  text: '#FFFFFF',
  muted: '#C9D8FF',
  danger: '#FF6B6B',
  shadowText: '#0B1E4D',
  panel: '#0B2263EB', // framed panels
  rim: '#FFE08A', // light gold edge of panels and buttons
  rimShade: '#B07D00', // its shaded underside
  ink: '#071638', // darkest navy: wells, plates
  inkOnGold: '#3A2600',
};

export const playerColors = {
  red: colors.red,
  green: colors.green,
  yellow: colors.yellow,
  blue: colors.blue,
};

export const colorLabel = (color) => (color ? color[0].toUpperCase() + color.slice(1) : '');
