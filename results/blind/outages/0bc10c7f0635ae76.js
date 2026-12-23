function solve(input) {
  const { window: [winStart, winEnd], gap, alerts } = input;
  
  // Filter alerts that have a valid intersection with the window
  // Intersection is [max(alertStart, winStart), min(alertEnd, winEnd))
  // Valid if start < end
  const clippedAlerts = [];
  for (const alert of alerts) {
    const [svc, aStart, aEnd] = alert;
    let iStart = Math.max(aStart, winStart);
    let iEnd = Math.min(aEnd, winEnd);
    
    if (iStart < iEnd) {
      clippedAlerts.push([svc, iStart, iEnd]);
    }
  }

  // Sort by start time, then service ID, then end time to ensure deterministic processing
  // This handles unsorted input and ensures we process chronologically
  clippedAlerts.sort((a, b) => {
    if (a[1] !== b[1]) return a[1] - b[1];
    if (a[0] !== b[0]) return a[0].localeCompare(b[0]);
    return a[2] - b[2];
  });

  // Merge intervals and group by service
  // We need to handle overlaps and gaps. Since we sorted by start time, 
  // we can iterate and merge. However, because multiple alerts for the same service 
  // might be interleaved with others (though unlikely in real logs, but possible here),
  // we must strictly group by service first or handle the merging carefully.
  
  // Approach: Group by service, then sort each group by start time, then merge.
  const groups = new Map();
  for (const [svc, s, e] of clippedAlerts) {
    if (!groups.has(svc)) {
      groups.set(svc, []);
    }
    groups.get(svc).push([s, e]);
  }

  const result = [];

  for (const svc of groups.keys()) {
    const intervals = groups.get(svc);
    // Sort intervals by start time
    intervals.sort((a, b) => a[0] - b[0]);

    let currentIncident = null;

    for (const [s, e] of intervals) {
      if (!currentIncident) {
        // Start new incident
        currentIncident = {
          service: svc,
          start: s,
          end: e,
          down: 0,
          lastEnd: e
        };
      } else {
        const timeSinceLastEnd = e - currentIncident.lastEnd;
        
        if (timeSinceLastEnd <= gap) {
          // Merge into current incident
          currentIncident.end = e;
          currentIncident.down += (e - s);
          currentIncident.lastEnd = e;
        } else {
          // Finalize current incident and start a new one
          result.push(currentIncident);
          
          currentIncident = {
            service: svc,
            start: s,
            end: e,
            down: 0,
            lastEnd: e
          };
        }
      }
    }
    
    // Push the last incident for this service
    if (currentIncident) {
      result.push(currentIncident);
    }
  }

  // Final sort: ascending by start, then ASCII service ID, then end
  result.sort((a, b) => {
    if (a.start !== b.start) return a.start - b.start;
    if (a.service !== b.service) return a.service.localeCompare(b.service);
    return a.end - b.end;
  });

  // Format output: remove internal 'lastEnd' and ensure structure matches requirement
  const finalResult = result.map(inc => ({
    service: inc.service,
    start: inc.start,
    end: inc.end,
    down: inc.down
  }));

  return finalResult;
}