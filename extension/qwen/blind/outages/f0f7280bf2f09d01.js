function solve(input) {
  const { window: [winStart, winEnd], gap, alerts } = input;
  
  if (winStart >= winEnd) return [];
  
  // Filter and normalize alerts
  let validAlerts = alerts
    .filter(a => a[0] !== undefined && a[1] !== undefined && a[2] !== undefined)
    .map(a => [a[0], a[1], a[2]])
    .filter(([start, end]) => start < end); // Ignore zero-length or reversed
  
  // Group by service
  const services = new Map();
  
  for (const [service, start, end] of validAlerts) {
    if (!services.has(service)) {
      services.set(service, []);
    }
    services.get(service).push({ start, end });
  }
  
  // Process each service
  const result = [];
  
  for (const [service, outages] of services.entries()) {
    // Sort outages by start time
    outages.sort((a, b) => a.start - b.start);
    
    // Merge overlapping or close intervals
    let incidents = [];
    let currentIncident = null;
    
    for (const outage of outages) {
      if (!currentIncident) {
        currentIncident = { start: outage.start, end: outage.end };
      } else {
        // Check if there is a gap larger than 'gap'
        const timeDiff = outage.start - currentIncident.end;
        
        if (timeDiff <= gap) {
          // Merge
          currentIncident.end = Math.max(currentIncident.end, outage.end);
        } else {
          // Start new incident
          incidents.push(currentIncident);
          currentIncident = { start: outage.start, end: outage.end };
        }
      }
    }
    
    if (currentIncident) {
      incidents.push(currentIncident);
    }
    
    // Clip incidents to the window and filter empty intersections
    for (const incident of incidents) {
      const clipStart = Math.max(incident.start, winStart);
      const clipEnd = Math.min(incident.end, winEnd);
      
      if (clipStart < clipEnd) {
        result.push({
          service,
          start: clipStart,
          end: clipEnd,
          down: clipEnd - clipStart
        });
      }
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