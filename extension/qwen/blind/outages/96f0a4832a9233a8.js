function solve(input) {
  const { window: [winStart, winEnd], gap, alerts } = input;
  
  // Filter alerts that have a non-empty intersection with the window
  // Intersection is [max(alert.start, winStart), min(alert.end, winEnd)]
  // We only care if max(start) < min(end)
  const clippedAlerts = alerts
    .filter(([service, alertStart, alertEnd]) => {
      const start = Math.max(alertStart, winStart);
      const end = Math.min(alertEnd, winEnd);
      return start < end;
    })
    .map(([service, alertStart, alertEnd]) => {
      const start = Math.max(alertStart, winStart);
      const end = Math.min(alertEnd, winEnd);
      return [service, start, end];
    });

  if (clippedAlerts.length === 0) {
    return [];
  }

  // Sort by start time, then service ID, then end time to ensure deterministic grouping
  clippedAlerts.sort((a, b) => {
    if (a[1] !== b[1]) return a[1] - b[1];
    if (a[0] !== b[0]) return a[0].localeCompare(b[0]);
    return a[2] - b[2];
  });

  const incidents = [];
  let currentService = null;
  let incidentStart = null;
  let incidentEnd = null;
  let incidentDown = 0;

  for (const [service, start, end] of clippedAlerts) {
    if (currentService === null) {
      // Start a new incident
      currentService = service;
      incidentStart = start;
      incidentEnd = end;
      incidentDown = end - start;
    } else if (service !== currentService) {
      // New service, finalize previous incident and start new one
      incidents.push({ service: currentService, start: incidentStart, end: incidentEnd, down: incidentDown });
      
      currentService = service;
      incidentStart = start;
      incidentEnd = end;
      incidentDown = end - start;
    } else {
      // Same service
      if (incidentEnd + gap >= start) {
        // Quiet time is within gap, extend the incident
        incidentEnd = Math.max(incidentEnd, end);
        // Add downtime only for the new part that isn't already covered
        const newDuration = end - start;
        const overlap = Math.min(incidentEnd, end) - Math.max(incidentStart, start);
        incidentDown += (newDuration - overlap);
      } else {
        // Quiet time exceeds gap, finalize current incident and start a new one
        incidents.push({ service: currentService, start: incidentStart, end: incidentEnd, down: incidentDown });
        
        incidentStart = start;
        incidentEnd = end;
        incidentDown = end - start;
      }
    }
  }

  // Push the last incident
  if (currentService !== null) {
    incidents.push({ service: currentService, start: incidentStart, end: incidentEnd, down: incidentDown });
  }

  return incidents;
}