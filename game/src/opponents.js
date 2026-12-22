export function sortStandings(karts) {
  return [...karts].sort((a, b) => (b.lap + b.progress) - (a.lap + a.progress));
}

export function opponentCallout(karts, player) {
  const standings = sortStandings(karts);
  const place = standings.indexOf(player) + 1;
  if (place === 1) return 'CLEAR WATER · KEEP THE RHYTHM';
  if (place === 2) return `${standings[0].name} IS HUNTING · FIND THE BLUE LINE`;
  if (place >= 5) return 'LAST LIGHT · ITEM WINDOW AHEAD';
  return 'PACK TIGHT · LATE BRAKE THE HAIRPIN';
}
