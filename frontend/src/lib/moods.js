export const MOODS = [
  { id: 'joy',     label: 'Joyful',   plant: 'Sunflower', color: '#F2B84B', petals: 12 },
  { id: 'calm',    label: 'Calm',     plant: 'Lavender',  color: '#9A8FD1', petals: 6 },
  { id: 'sad',     label: 'Heavy',    plant: 'Bluebell',  color: '#5F9BD0', petals: 5, droop: true },
  { id: 'angry',   label: 'Fired up', plant: 'Poppy',     color: '#D8452F', petals: 5 },
  { id: 'anxious', label: 'Restless', plant: 'Thistle',   color: '#B05C9E', petals: 16, spiky: true },
  { id: 'love',    label: 'Tender',   plant: 'Rose',      color: '#E58AA5', petals: 8 },
  { id: 'tired',   label: 'Drained',  plant: 'Fern',      color: '#5E9470', petals: 0 },
]
export const moodById = Object.fromEntries(MOODS.map(m => [m.id, m]))

export const THEMES = [
  { id: 'dawn',       label: 'Dawn' },
  { id: 'dusk',       label: 'Dusk' },
  { id: 'midnight',   label: 'Midnight' },
  { id: 'glasshouse', label: 'Glasshouse' },
]
