function solve(input) {
  const { window: [winStart, winEnd], gap, alerts } = input;
  if (winStart >= winEnd) return [];
  
  let incidents = [];
  
  for (const alert of alerts) {
    const [service, alertStart, alertEnd] = alert;
    
    // Ignore reversed or zero-length alerts
    if (alertStart >= alertEnd) continue;
    
    // Calculate intersection with the window [winStart, winEnd)
    let iStart = Math.max(winStart, alertStart);
    let iEnd = Math.min(winEnd, alertEnd);
    
    // Ignore empty intersections
    if (iStart >= iEnd) continue;
    
    incidents.push({ service, start: iStart, end: iEnd });
  }
  
  if (incidents.length === 0) return [];
  
  // Sort by start time, then service ID, then end time
  incidents.sort((a, b) => {
    if (a.start !== b.start) return a.start - b.start;
    if (a.service !== b.service) return a.service < b.service ? -1 : 1;
    return a.end - b.end;
  });
  
  let result = [];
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
      // Check if this period connects with the current incident
      const quietTime = item.start - currentIncident.end;
      
      if (quietTime <= gap) {
        // Merge into current incident
        currentIncident.end = item.end;
        currentIncident.down += (item.end - item.start);
      } else {
        // Push current incident and start a new one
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
  
  // Push the last incident if exists
  if (currentIncident) {
    result.push(currentIncident);
  }
  
  return result;
}