function solve(input) {
  const { window: [winStart, winEnd], gap, alerts } = input;
  
  // Filter and normalize alerts
  const validAlerts = [];
  for (const alert of alerts) {
    if (!Array.isArray(alert) || alert.length !== 3) continue;
    const [service, start, end] = alert;
    
    // Validate service ID: nonempty ASCII alphanumeric
    if (typeof service !== 'string' || service.length === 0) continue;
    if (!/^[a-zA-Z0-9]+$/.test(service)) continue;
    
    // Validate times: integers, start < end
    if (!Number.isInteger(start) || !Number.isInteger(end)) continue;
    if (start >= end) continue;
    
    // Clip to window [winStart, winEnd)
    const clippedStart = Math.max(winStart, start);
    const clippedEnd = Math.min(winEnd, end);
    
    // Drop empty intersections
    if (clippedStart < clippedEnd) {
      validAlerts.push({ service, start: clippedStart, end: clippedEnd });
    }
  }

  // Group by service
  const byService = new Map();
  for (const alert of validAlerts) {
    if (!byService.has(alert.service)) {
      byService.set(alert.service, []);
    }
    byService.get(alert.service).push(alert);
  }

  // Process each service to merge overlapping or gap-connected intervals
  const result = [];

  for (const [service, alerts] of byService) {
    // Sort alerts by start time
    alerts.sort((a, b) => a.start - b.start || a.end - b.end);

    let currentIncidentStart = null;
    let currentIncidentEnd = null;
    let currentDownTime = 0;
    let lastEnd = -Infinity;

    for (const alert of alerts) {
      const start = alert.start;
      const end = alert.end;

      if (currentIncidentStart === null) {
        // Start a new incident
        currentIncidentStart = start;
        currentIncidentEnd = end;
        currentDownTime = end - start;
        lastEnd = end;
      } else {
        const timeSinceLastEnd = start - lastEnd;
        
        if (timeSinceLastEnd <= gap) {
          // Merge with current incident
          currentIncidentEnd = Math.max(currentIncidentEnd, end);
          currentDownTime += (end - start);
          lastEnd = end;
        } else {
          // Close current incident and start a new one
          result.push({ service, start: currentIncidentStart, end: currentIncidentEnd, down: currentDownTime });
          
          currentIncidentStart = start;
          currentIncidentEnd = end;
          currentDownTime = end - start;
          lastEnd = end;
        }
      }
    }

    // Push the final incident if one exists
    if (currentIncidentStart !== null) {
      result.push({ service, start: currentIncidentStart, end: currentIncidentEnd, down: currentDownTime });
    }
  }

  // Sort by start, then service, then end
  result.sort((a, b) => {
    if (a.start !== b.start) return a.start - b.start;
    if (a.service !== b.service) return a.service.localeCompare(b.service);
    return a.end - b.end;
  });

  return result;
}