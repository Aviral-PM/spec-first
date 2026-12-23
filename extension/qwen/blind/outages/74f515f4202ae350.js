function solve(input) {
  const { window: [winStart, winEnd], gap, alerts } = input;
  
  // Filter and normalize alerts
  const validAlerts = [];
  for (const alert of alerts) {
    if (!Array.isArray(alert) || alert.length !== 3) continue;
    const [service, start, end] = alert;
    if (typeof service !== 'string' || service.length === 0) continue;
    if (!/^[a-zA-Z0-9]+$/.test(service)) continue;
    if (!Number.isInteger(start) || !Number.isInteger(end)) continue;
    if (start >= end) continue; // Ignore zero-length or reversed
    
    // Clip to window
    const clippedStart = Math.max(winStart, start);
    const clippedEnd = Math.min(winEnd, end);
    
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

  // Process each service
  const incidents = [];
  
  for (const [service, alerts] of byService.entries()) {
    // Sort alerts by start time
    alerts.sort((a, b) => a.start - b.start);
    
    // Merge overlapping or gap-connected intervals
    let currentIncident = null;
    
    for (const alert of alerts) {
      if (!currentIncident) {
        currentIncident = {
          service,
          start: alert.start,
          end: alert.end,
          coveredSet: new Set(),
          totalCovered: 0
        };
      } else {
        // Check if there is a gap larger than 'gap' minutes between the last end and current start
        const timeSinceLastEnd = alert.start - currentIncident.end;
        
        if (timeSinceLastEnd <= gap) {
          // Merge: extend the incident
          currentIncident.end = Math.max(currentIncident.end, alert.end);
          
          // Add covered minutes to the set (handling overlaps correctly)
          for (let t = alert.start; t < alert.end; t++) {
            if (!currentIncident.coveredSet.has(t)) {
              currentIncident.coveredSet.add(t);
              currentIncident.totalCovered++;
            }
          }
        } else {
          // Save current incident and start a new one
          incidents.push(currentIncident);
          currentIncident = {
            service,
            start: alert.start,
            end: alert.end,
            coveredSet: new Set(),
            totalCovered: 0
          };
        }
      }
    }
    
    // Push the last incident if exists
    if (currentIncident) {
      incidents.push(currentIncident);
    }
  }

  // Calculate final down time and format output
  const result = [];
  for (const inc of incidents) {
    result.push({
      service: inc.service,
      start: inc.start,
      end: inc.end,
      down: inc.totalCovered
    });
  }

  // Sort by start, then service, then end
  result.sort((a, b) => {
    if (a.start !== b.start) return a.start - b.start;
    if (a.service !== b.service) return a.service.localeCompare(b.service);
    return a.end - b.end;
  });

  return result;
}