// Zentrale Einstellungen des Vertical Slice.
export const MAP = { w: 28, d: 18, seg: 2, waterLevel: -0.32 }; // 1 Einheit = 1 Kachel
export const BASES = { men: { x: -9.5, z: 4.2 }, mas: { x: 9.5, z: -4.2 } };
export const LAKE = { x: 2.5, z: 6.8, r: 3.0 };

export const COLORS = {
  plum: '#1c0e22', resNeon: '#34f2ff', macNeon: '#ff2a46',
  resTeam: '#ff8a1e', macTeam: '#ff2a46',
  sky: '#a596b8', fog: '#a596b8', sun: '#ffd7a3',
  ambientSky: '#9b8cff', ambientGround: '#3b2550'
};

export const FACTIONS = {
  men: { id: 'men', name: 'Widerstand', neon: COLORS.resNeon, team: COLORS.resTeam, player: true },
  mas: { id: 'mas', name: 'Maschinen', neon: COLORS.macNeon, team: COLORS.macTeam, player: false }
};

// Grafikstufen Niedrig/Mittel/Hoch folgen in Etappe C; hier nur die Schalter dafür.
export const GFX = { pixelRatioMax: 2, shadows: true, shadowMapSize: 2048, outlines: true, antialias: true };

export const CAMERA = { fov: 40, pitch: 0.98, minDist: 5, maxDist: 24, startDist: 21, rotSpeed: 1.8, edgePx: 14 };
