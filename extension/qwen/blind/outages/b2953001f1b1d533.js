function solve(input) {
  const { window: [winStart, winEnd], gap, alerts } = input;
  if (winStart >= winEnd || gap < 0) return [];

  let result = [];
  const sortedAlerts = [...alerts].sort((a, b) => a[1] - b[1]);

  for (const [service, alertStart, alertEnd] of sortedAlerts) {
    if (!service || !/^[A-Za-z0-9]+$/.test(service)) continue;
    if (alertStart >= alertEnd) continue;

    const clippedStart = Math.max(winStart, alertStart);
    const clippedEnd = Math.min(winEnd, alertEnd);

    if (clippedStart < clippedEnd) {
      result.push({ service, start: clippedStart, end: clippedEnd });
    }
  }

  let incidents = [];
  let currentIncident = null;

  for (const item of result) {
    if (!currentIncident) {
      currentIncident = { service: item.service, start: item.start, end: item.end, down: item.end - item.start };
    } else if (item.service === currentIncident.service && item.start <= currentIncident.end) {
      const quietTime = item.start - currentIncident.end;
      if (quietTime <= gap) {
        currentIncident.end = Math.max(currentIncident.end, item.end);
        currentIncident.down += (item.end - item.start);
      } else {
        incidents.push(currentIncident);
        currentIncident = { service: item.service, start: item.start, end: item.end, down: item.end - item.start };
      }
    } else if (item.service !== currentIncident.service) {
      incidents.push(currentIncident);
      currentIncident = { service: item.service, start: item.start, end: item.end, down: item.end - item.start };
    } else {
      // This case should theoretically not happen due to sorting if start <= prevEnd is false but service matches
      // However, if we have overlapping intervals of same service that were split by gap logic incorrectly or just overlaps
      // The logic above handles merging. If we reach here with same service and start > currentIncident.end, it's a new incident.
      // But wait, the condition `item.start <= currentIncident.end` covers overlaps and touches.
      // If `item.service === currentIncident.service` and `item.start > currentIncident.end`, we treat as new.
      incidents.push(currentIncident);
      currentIncident = { service: item.service, start: item.start, end: item.end, down: item.end - item.start };
    }
  }

  if (currentIncident) {
    incidents.push(currentIncident);
  }

  incidents.sort((a, b) => a.start - b.start || a.service.localeCompare(b.service) || b.end - a.end);

  return incidents.map(i => ({ service: i.service, start: i.start, end: i.end, down: i.down }));
}