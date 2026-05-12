export function formatStops(stops) {
  if (!stops || stops.length === 0) return "";
  return `${stops[0]} → ${stops[stops.length - 1]}`;
}

export function reverseStops(stops) {
  return [...stops].reverse();
}

export function getStopCount(stops) {
  return stops?.length || 0;
}
