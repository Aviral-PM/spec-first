function solve(input) {
  const { window: [winStart, winEnd], gap, alerts } = input;
  
  // Filter and normalize alerts
  const validAlerts = [];
  for (const alert of alerts) {
    if (!Array.isArray(alert) || alert.length !== 3) continue;
    const [service, start, end] = alert;
    const s = Number(start);
    const e = Number(end);
    
    // Validate types and ranges
    if (typeof service !== 'string' || service === '') continue;
    if (!/^[a-zA-Z0-9]+$/.test(service)) continue;
    if (!Number.isInteger(s) || !Number.isInteger(e)) continue;
    if (s < 0 || e < 0 || s >= e) continue; // Ignore zero-length or reversed
    
    validAlerts.push({ service, start: s, end: e });
  }

  // Group by service
  const byService = new Map();
  for (const a of validAlerts) {
    if (!byService.has(a.service)) {
      byService.set(a.service, []);
    }
    byService.get(a.service).push(a);
  }

  const result = [];

  // Process each service
  for (const [service, rawAlerts] of byService) {
    // Filter alerts that have any intersection with the window
    const clippedAlerts = [];
    for (const a of rawAlerts) {
      const start = Math.max(a.start, winStart);
      const end = Math.min(a.end, winEnd);
      
      if (start < end) {
        clippedAlerts.push({ service, start, end });
      }
    }

    if (clippedAlerts.length === 0) continue;

    // Sort by start time
    clippedAlerts.sort((a, b) => a.start - b.start);

    // Merge overlapping or close intervals
    const incidents = [];
    let currentIncident = null;

    for (const a of clippedAlerts) {
      if (currentIncident === null) {
        currentIncident = { service: a.service, start: a.start, end: a.end, down: 0 };
      } else {
        // Check if there is a gap larger than 'gap'
        const timeSinceLastEnd = a.start - currentIncident.end;
        
        if (timeSinceLastEnd <= gap) {
          // Merge
          currentIncident.end = Math.max(currentIncident.end, a.end);
          // Add duration of new part, but avoid double counting if overlaps
          const overlapStart = Math.max(currentIncident.end, a.start);
          const overlapEnd = Math.min(currentIncident.end, a.end);
          
          if (overlapStart < overlapEnd) {
            currentIncident.down += (overlapEnd - overlapStart);
          }
        } else {
          // Finalize current incident
          incidents.push(currentIncident);
          currentIncident = { service: a.service, start: a.start, end: a.end, down: 0 };
        }
      }
    }
    
    if (currentIncident !== null) {
      incidents.push(currentIncident);
    }

    // Sort incidents by start time (already sorted due to input order, but ensure stability)
    incidents.sort((a, b) => a.start - b.start);
    result.push(...incidents);
  }

  // Final global sort: start, then service (ASCII), then end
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