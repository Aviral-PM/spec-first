function solve(input) {
  const { window: [winStart, winEnd], gap, alerts } = input;
  
  if (winStart >= winEnd) return [];
  if (!Array.isArray(alerts)) return [];

  // Filter valid alerts: non-empty, sorted start < end, and within the global window bounds
  let filteredAlerts = alerts.filter(a => {
    if (!Array.isArray(a) || a.length !== 3) return false;
    const [service, s, e] = a;
    if (typeof service !== 'string' || service.trim() === '') return false;
    // Service ID check: nonempty ASCII alphanumeric
    if (!/^[a-zA-Z0-9]+$/.test(service)) return false;
    if (s >= e) return false; // Ignore zero-length or reversed alerts
    // Clip to window bounds
    const clippedS = Math.max(s, winStart);
    const clippedE = Math.min(e, winEnd);
    if (clippedS < clippedE) {
      return true;
    }
    return false;
  });

  // Group by service
  const services = {};
  
  for (const [service, s, e] of filteredAlerts) {
    if (!services[service]) {
      services[service] = [];
    }
    services[service].push({ s, e });
  }

  const result = [];

  for (const service in services) {
    const intervals = services[service];
    
    // Sort intervals by start time
    intervals.sort((a, b) => a.s - b.s);

    // Merge intervals based on gap
    let incidents = [];
    let currentIncident = null;

    for (const interval of intervals) {
      if (currentIncident === null) {
        currentIncident = { s: interval.s, e: interval.e, down: interval.e - interval.s };
      } else {
        const timeDiff = interval.s - currentIncident.e;
        
        // If the gap between the end of the last incident and start of this one is <= gap
        if (timeDiff <= gap) {
          // Merge
          currentIncident.e = Math.max(currentIncident.e, interval.e);
          currentIncident.down += (interval.e - interval.s);
          // Note: We do not subtract the gap because the problem says "down counts only minutes actually covered"
          // and "excluding all quiet gaps". The previous calculation `currentIncident.down` already excluded the gap.
          // When merging, we add the new duration. The gap between them is not added to down.
        } else {
          // Start a new incident
          incidents.push(currentIncident);
          currentIncident = { s: interval.s, e: interval.e, down: interval.e - interval.s };
        }
      }
    }
    
    if (currentIncident !== null) {
      incidents.push(currentIncident);
    }

    // Add to result
    for (const incident of incidents) {
      result.push({
        service,
        start: incident.s,
        end: incident.e,
        down: incident.down
      });
    }
  }

  // Sort the whole report by start, then service in ASCII order, then end
  result.sort((a, b) => {
    if (a.start !== b.start) return a.start - b.start;
    if (a.service !== b.service) return a.service.localeCompare(b.service);
    return a.end - b.end;
  });

  return result;
}