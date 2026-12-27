/** Each exhibition hangs in the same garden at a different time of day. */
export type MoodName = 'golden' | 'dusk' | 'morning' | 'night'

export type Mood = {
  skyTop: string; skyMid: string; skyLow: string
  sun: string; shade: string
  grassLo: string; grassHi: string; path: string
  cloudLit: string; cloudShade: string
  leafA: [string, string, string]
  leafB: [string, string, string]
  leafC: [string, string, string]
  /** the great cherry tree, its falling petals and the carpet they make */
  sakura: [string, string, string]
  night: number
}

export const MOODS: Record<MoodName, Mood> = {
  golden: {
    skyTop: '#3d8fd6', skyMid: '#a5daf0', skyLow: '#fff0d2',
    sun: '#fff3d6', shade: '#8b9bd6',
    grassLo: '#5fae5e', grassHi: '#c3e077', path: '#f0dfba',
    cloudLit: '#ffffff', cloudShade: '#b9d3ee',
    leafA: ['#d9698f', '#f7a3b8', '#ffe3e0'],
    leafB: ['#3f8f63', '#79c06a', '#d3ea86'],
    leafC: ['#8a78d6', '#b9a6f2', '#ece2ff'],
    sakura: ['#d083b0', '#fac0db', '#fff2f8'],
    night: 0,
  },
  dusk: {
    skyTop: '#4a4fa8', skyMid: '#ef9aa8', skyLow: '#ffd9a0',
    sun: '#ffd0a0', shade: '#7a70b8',
    grassLo: '#5d8f62', grassHi: '#dcbf6c', path: '#eec6a2',
    cloudLit: '#ffe0cf', cloudShade: '#b58fc4',
    leafA: ['#b8447c', '#f07f8f', '#ffcfa8'],
    leafB: ['#4a7a5c', '#a3a85a', '#f5cf78'],
    leafC: ['#6a55b8', '#b583d6', '#ffcadf'],
    sakura: ['#ab5c9c', '#f0a2c8', '#ffdde4'],
    night: 0.3,
  },
  morning: {
    skyTop: '#6fb7de', skyMid: '#c9ecec', skyLow: '#fdf6ea',
    sun: '#fffaf0', shade: '#9db4dc',
    grassLo: '#63b48c', grassHi: '#c6ecab', path: '#f3ead6',
    cloudLit: '#ffffff', cloudShade: '#cadfec',
    leafA: ['#e58fae', '#fbc4d0', '#fff3f1'],
    leafB: ['#4aa583', '#8dd4a0', '#e2f6c0'],
    leafC: ['#7f9fe0', '#b4ccf7', '#eef5ff'],
    sakura: ['#dd9ab6', '#fbd3de', '#fffaf8'],
    night: 0,
  },
  night: {
    skyTop: '#101a4a', skyMid: '#2f4f94', skyLow: '#7f8fcf',
    sun: '#b4c8ff', shade: '#525ea6',
    grassLo: '#2f6478', grassHi: '#6fb0a0', path: '#a9aed0',
    cloudLit: '#a3b2e6', cloudShade: '#46589e',
    leafA: ['#6b4a9e', '#b27fd0', '#f3c4ee'],
    leafB: ['#26566e', '#4a9088', '#a9dcb4'],
    leafC: ['#4a55b0', '#7f8fe6', '#cfe0ff'],
    sakura: ['#7a5bab', '#c99add', '#fbe2f8'],
    night: 1,
  },
}
