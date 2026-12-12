export function levelConfig(level) {
  const table = [
    null,
    { cols: 15, rows: 11, loops: 3,  daylight: 5.2, fuel: 100, compass: 3, chalk: 8,  door: false, name: 'First Sprouts' },
    { cols: 19, rows: 13, loops: 6,  daylight: 4.8, fuel: 95,  compass: 3, chalk: 8,  door: false, name: 'Twin Hedges' },
    { cols: 25, rows: 17, loops: 10, daylight: 4.4, fuel: 90,  compass: 3, chalk: 10, door: true,  name: 'The Locked Gate' },
    { cols: 27, rows: 19, loops: 14, daylight: 4.0, fuel: 85,  compass: 2, chalk: 10, door: true,  name: 'Shade Is Short' },
    { cols: 31, rows: 21, loops: 18, daylight: 3.6, fuel: 80,  compass: 2, chalk: 12, door: true,  name: 'Deep Canopy' },
    { cols: 35, rows: 23, loops: 24, daylight: 3.2, fuel: 75,  compass: 2, chalk: 12, door: true,  name: 'Last Sunbeam' },
  ];
  if (level < table.length) return { level, ...table[level] };
  const extra = level - 6;
  return { level, cols: 35 + extra * 2, rows: 23 + extra * 2, loops: 24 + extra * 4,
    daylight: Math.max(2.6, 3.2 - extra * 0.15), fuel: Math.max(55, 75 - extra * 3),
    compass: 2, chalk: 12, door: true, name: 'Beyond the Map' };
}

export const MAX_LISTED_LEVEL = 6;
