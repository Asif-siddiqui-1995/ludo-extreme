// One palette for every screen: a cream page, white panels, navy text and
// pastel cards.
export const colors = {
  background: '#FAF8F7',
  surface: '#FFFFFF', // panels
  well: '#F0EFF4', // round buttons, inputs, empty slots
  border: '#E1E0E8',
  edge: '#D3D0DD', // thicker lower edge of panels
  text: '#1C2540',
  muted: '#4C5468',
  accent: '#6440CC', // avatar, selection
  accentSoft: '#F3EEFF',
  danger: '#C21B24',
  red: '#F3232C', // the four player colors match the board
  green: '#00A650',
  yellow: '#FFDC00',
  blue: '#1683B2',
};

export const playerColors = {
  red: colors.red,
  green: colors.green,
  yellow: colors.yellow,
  blue: colors.blue,
};

// Text on a player color: white is unreadable on yellow.
export const onPlayerColor = (color) => (color === colors.yellow ? colors.text : '#FFFFFF');

// Pale card colors: [top, bottom, border, strong].
export const pastels = {
  blue: ['#DCEBFF', '#C6DFFE', '#B2D2FA', '#17508F'],
  green: ['#DFF8D6', '#C9F2C2', '#B5E6AE', '#146B2A'],
  orange: ['#FFE6CF', '#FDD6B4', '#F8C79E', '#7A3F16'],
  purple: ['#EADFFE', '#D5C2FD', '#C5AEF8', '#45278F'],
  red: ['#FFE5E3', '#FFCFCB', '#F7B9B4', '#A3151D'],
  yellow: ['#FFF5CC', '#FFE99A', '#F3D672', '#6B4E00'],
};

export const colorLabel = (color) => (color ? color[0].toUpperCase() + color.slice(1) : '');
