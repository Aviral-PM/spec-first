function solve(input) {
  const { window: [winStart, winEnd], gap, alerts } = input;
  if (winStart >= winEnd || gap < 0 || !Array.isArray(alerts)) return [];

  let incidents = [];

  for (const alert of alerts) {
    if (!Array.isArray(alert) || alert.length !== 3) continue;
    const [service, aStart, aEnd] = alert;
    if (typeof service !== 'string' || !service || !/^[a-zA-Z0-9]+$/.test(service)) continue;
    if (typeof aStart !== 'number' || typeof aEnd !== 'number' || Number.isNaN(aStart) || Number.isNaN(aEnd)) continue;
    if (aStart >= aEnd) continue;

    const s = Math.max(winStart, aStart);
    const e = Math.min(winEnd, aEnd);
    if (s >= e) continue;

    incidents.push({ service, start: s, end: e });
  }

  incidents.sort((a, b) => {
    if (a.start !== b.start) return a.start - b.start;
    if (a.service !== b.service) return a.service < b.service ? -1 : 1;
    return a.end - b.end;
  });

  const result = [];
  let currentIncident = null;

  for (const inc of incidents) {
    if (!currentIncident) {
      currentIncident = { service: inc.service, start: inc.start, end: inc.end, down: 0 };
    } else if (inc.service === currentIncident.service && inc.start <= currentIncident.end + gap) {
      const overlapStart = Math.max(currentIncident.start, inc.start);
      const overlapEnd = Math.min(currentIncident.end, inc.end);
      const overlapLen = overlapEnd - overlapStart;

      if (overlapLen > 0) {
        currentIncident.end = Math.max(currentIncident.end, inc.end);
        currentIncident.down += inc.end - inc.start - overlapLen;
      } else {
        currentIncident.down += inc.end - inc.start;
      }
    } else {
      result.push(currentIncident);
      currentIncident = { service: inc.service, start: inc.start, end: inc.end, down: 0 };
    }
  }

  if (currentIncident) result.push(currentIncident);

  return result;
}