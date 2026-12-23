function solve(input) {
  const { window: [winStart, winEnd], gap, alerts } = input;
  if (winStart >= winEnd || gap < 0) return [];

  const clippedAlerts = [];
  for (const alert of alerts) {
    if (!alert || !Array.isArray(alert) || alert.length !== 3) continue;
    const [service, aStart, aEnd] = alert;
    if (typeof service !== 'string' || service.length === 0) continue;
    if (!/^[A-Za-z0-9]+$/.test(service)) continue;
    if (typeof aStart !== 'number' || typeof aEnd !== 'number') continue;
    if (aStart >= aEnd) continue;

    const s = Math.max(winStart, aStart);
    const e = Math.min(winEnd, aEnd);
    if (s < e) {
      clippedAlerts.push([service, s, e]);
    }
  }

  if (clippedAlerts.length === 0) return [];

  clippedAlerts.sort((a, b) => {
    if (a[1] !== b[1]) return a[1] - b[1];
    if (a[2] !== b[2]) return a[2] - b[2];
    return a[0].localeCompare(b[0]);
  });

  const incidents = [];
  let currentIncident = null;

  for (const [service, start, end] of clippedAlerts) {
    if (!currentIncident || currentIncident.service !== service) {
      if (currentIncident) {
        incidents.push(currentIncident);
      }
      currentIncident = { service, start, end: start };
    } else {
      if (end - currentIncident.end <= gap) {
        currentIncident.end = Math.max(currentIncident.end, end);
      } else {
        incidents.push(currentIncident);
        currentIncident = { service, start, end: start };
      }
    }
  }
  if (currentIncident) {
    incidents.push(currentIncident);
  }

  const result = [];
  for (const incident of incidents) {
    let down = 0;
    let prev = -Infinity;
    for (const alert of clippedAlerts) {
      if (alert.service !== incident.service) continue;
      const [_, aStart, aEnd] = alert;
      const overlapStart = Math.max(incident.start, aStart);
      const overlapEnd = Math.min(incident.end, aEnd);
      if (overlapStart < overlapEnd) {
        if (prev === -Infinity || prev >= overlapEnd) {
          down += overlapEnd - overlapStart;
        } else {
          const gapSize = overlapStart - prev;
          if (gapSize > 0) {
            down += overlapEnd - overlapStart - gapSize;
          }
        }
        prev = overlapEnd;
      }
    }

    result.push({
      service: incident.service,
      start: incident.start,
      end: incident.end,
      down: down
    });
  }

  result.sort((a, b) => {
    if (a.start !== b.start) return a.start - b.start;
    if (a.service !== b.service) return a.service.localeCompare(b.service);
    return a.end - b.end;
  });

  return result;
}