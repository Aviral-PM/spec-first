function solve(input) {
  const { window, gap, alerts } = input;
  const [winStart, winEnd] = window;
  
  if (winStart >= winEnd) return [];
  if (gap < 0) return [];

  // Filter and normalize alerts: remove zero-length or reversed intervals
  const validAlerts = alerts.filter(a => {
    const [service, start, end] = a;
    if (typeof service !== 'string' || service.length === 0) return false;
    if (!/^[a-zA-Z0-9]+$/.test(service)) return false;
    if (start >= end) return false;
    // Clip to window bounds
    const clippedStart = Math.max(start, winStart);
    const clippedEnd = Math.min(end, winEnd);
    return clippedStart < clippedEnd;
  });

  // Group by service
  const byService = new Map();
  for (const alert of validAlerts) {
    const [service, start, end] = alert;
    if (!byService.has(service)) {
      byService.set(service, []);
    }
    byService.get(service).push({ start, end });
  }

  const result = [];

  for (const [service, intervals] of byService) {
    // Sort intervals by start time
    intervals.sort((a, b) => a.start - b.start || a.end - b.end);

    // Merge intervals based on gap threshold
    const incidents = [];
    let currentIncident = null;

    for (const interval of intervals) {
      if (!currentIncident) {
        currentIncident = { service, start: interval.start, end: interval.end, down: interval.end - interval.start };
      } else {
        const quietTime = currentIncident.end - interval.start;
        if (quietTime <= gap) {
          // Merge into current incident
          currentIncident.end = Math.max(currentIncident.end, interval.end);
          currentIncident.down += (interval.end - interval.start);
        } else {
          // Finalize current incident and start a new one
          incidents.push(currentIncident);
          currentIncident = { service, start: interval.start, end: interval.end, down: interval.end - interval.start };
        }
      }
    }
    if (currentIncident) {
      incidents.push(currentIncident);
    }

    // Sort incidents for this service by start, then end
    incidents.sort((a, b) => a.start - b.start || a.end - b.end);
    
    result.push(...incidents);
  }

  // Final sort: by start, then service (ASCII), then end
  result.sort((a, b) => {
    if (a.start !== b.start) return a.start - b.start;
    if (a.service !== b.service) return a.service.localeCompare(b.service);
    return a.end - b.end;
  });

  // Format output
  return result.map(i => ({
    service: i.service,
    start: i.start,
    end: i.end,
    down: i.down
  }));
}