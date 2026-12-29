const PATHS = {
  back: 'M15 5l-7 7 7 7',
  plus: 'M12 5v14M5 12h14',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  close: 'M6 6l12 12M18 6L6 18',
  camera: 'M4 8h3l2-3h6l2 3h3v11H4zM15.5 13a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0z',
  fridge: 'M8.5 2.5h7A2.5 2.5 0 0 1 18 5v14a2.5 2.5 0 0 1-2.5 2.5h-7A2.5 2.5 0 0 1 6 19V5a2.5 2.5 0 0 1 2.5-2.5zM6 9.5h12M9 5.5V7M9 12.5v3',
  list: 'M4 6.5L5.5 8l3-3M4 15.5L5.5 17l3-3M12.5 6.5H20M12.5 15.5H20',
  trophy: 'M7.5 4h9v6a4.5 4.5 0 0 1-9 0zM7.5 6H4c0 3 1.500 4.5 3.800 4.5M16.5 6H20c0 3-1.500 4.5-3.800 4.5M12 14.5V19M8.500 20h7',
  people: 'M12 8a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0zM19.5 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zM2.5 20c0-4 2.5-6 6-6s6 2 6 6M17 15.5c2.800 0 4.5 1.5 4.5 4.5',
};
export function Icon({ name, size = 24 }: { name: keyof typeof PATHS; size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d={PATHS[name]} /></svg>;
}
