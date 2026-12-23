function solve(input) {
  const { window, gap, alerts } = input;
  const [winStart, winEnd] = window;
  if (winStart >= winEnd) return [];

  let incidents = [];

  for (const alert of alerts) {
    if (!Array.isArray(alert) || alert.length !== 3) continue;
    const [service, aStart, aEnd] = alert;
    
    // Validate service ID: nonempty ASCII alphanumeric
    if (typeof service !== 'string' || service.length === 0) continue;
    if (!/^[a-zA-Z0-9]+$/.test(service)) continue;

    // Validate alert times: ignore reversed or zero-length
    if (typeof aStart !== 'number' || typeof aEnd !== 'number') continue;
    if (aStart >= aEnd) continue;

    // Calculate intersection with window [winStart, winEnd)
    const iStart = Math.max(winStart, aStart);
    const iEnd = Math.min(winEnd, aEnd);

    if (iStart < iEnd) {
      incidents.push({ service, start: iStart, end: iEnd });
    }
  }

  // Sort by start time first to ensure chronological processing
  incidents.sort((a, b) => a.start - b.start || a.service.localeCompare(b.service));

  const result = [];
  let currentIncident = null;

  for (const item of incidents) {
    if (!currentIncident) {
      // Start a new incident
      currentIncident = {
        service: item.service,
        start: item.start,
        end: item.end,
        down: item.end - item.start
      };
    } else {
      const diff = item.start - currentIncident.end;
      
      if (diff <= gap) {
        // Merge into current incident
        currentIncident.end = Math.max(currentIncident.end, item.end);
        currentIncident.down += (item.end - item.start);
      } else {
        // Push completed incident and start a new one
        result.push(currentIncident);
        currentIncident = {
          service: item.service,
          start: item.start,
          end: item.end,
          down: item.end - item.start
        };
      }
    }
  }

  if (currentIncident) {
    result.push(currentIncident);
  }

  // Final sort requirement: ascending by start, then ASCII service ID, then end
  result.sort((a, b) => {
    if (a.start !== b.start) return a.start - b.start;
    if (a.service !== b.service) return a.service.localeCompare(b.service);
    return a.end - b.end;
  });

  return result;
}