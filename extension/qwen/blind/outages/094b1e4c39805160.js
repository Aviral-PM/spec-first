function solve(input) {
  const { window: [winStart, winEnd], gap, alerts } = input;
  
  if (winStart >= winEnd) return [];
  
  // Filter alerts that have a non-empty intersection with the window
  // Intersection is [max(alertStart, winStart), min(alertEnd, winEnd)]
  // Valid only if start < end
  const clippedAlerts = alerts.filter(a => {
    const alertStart = a[1];
    const alertEnd = a[2];
    
    // Ignore reversed or zero-length alerts first
    if (alertStart >= alertEnd) return false;
    
    const intersectStart = Math.max(alertStart, winStart);
    const intersectEnd = Math.min(alertEnd, winEnd);
    
    return intersectStart < intersectEnd;
  });

  // Sort clipped alerts by start time, then by service ID (ASCII order)
  clippedAlerts.sort((a, b) => {
    if (a[1] !== b[1]) return a[1] - b[1];
    return a[0].localeCompare(b[0]);
  });

  const incidents = [];
  let currentService = null;
  let currentStart = null;
  let currentEnd = null;
  
  // Helper to add the current incident if it exists
  const finalizeIncident = () => {
    if (currentService !== null) {
      // Calculate downtime: total span minus quiet time
      const span = currentEnd - currentStart;
      let quietTime = 0;
      
      for (let i = 1; i < clippedAlerts.length; i++) {
        const prevEnd = clippedAlerts[i-1][2];
        const currStart = clippedAlerts[i][1];
        
        if (prevEnd < currStart) {
          quietTime += (currStart - prevEnd);
        }
      }
      
      // Actually, we need to calculate quiet time relative to the incident span [currentStart, currentEnd]
      // The quiet time is the sum of gaps between alert intervals within this incident group.
      // But wait, the definition says "Down counts each covered minute once and excludes all quiet time within the span."
      // So Down = (currentEnd - currentStart) - totalQuietTime
      
      let totalQuietTime = 0;
      for (let i = 1; i < clippedAlerts.length; i++) {
        const prevEnd = clippedAlerts[i-1][2];
        const currStart = clippedAlerts[i][1];
        
        if (prevEnd < currStart) {
          totalQuietTime += (currStart - prevEnd);
        }
      }
      
      incidents.push({
        service: currentService,
        start: currentStart,
        end: currentEnd,
        down: span - totalQuietTime
      });
    }
  };

  for (let i = 0; i < clippedAlerts.length; i++) {
    const [service, alertStart, alertEnd] = clippedAlerts[i];
    
    if (currentService === null) {
      currentService = service;
      currentStart = alertStart;
      currentEnd = alertEnd;
    } else {
      // Check if this alert connects to the previous one within the gap
      const prevEnd = clippedAlerts[i-1][2];
      
      if (alertStart - prevEnd <= gap) {
        // Merge: extend the end time
        currentEnd = Math.max(currentEnd, alertEnd);
      } else {
        // Gap is too large, finalize current incident and start a new one
        finalizeIncident();
        currentService = service;
        currentStart = alertStart;
        currentEnd = alertEnd;
      }
    }
  }
  
  // Don't forget the last incident
  if (currentService !== null) {
    finalizeIncident();
  }

  // Final sort: ascending by start, then ASCII service ID, then end
  incidents.sort((a, b) => {
    if (a.start !== b.start) return a.start - b.start;
    if (a.service !== b.service) return a.service.localeCompare(b.service);
    return a.end - b.end;
  });

  return incidents;
}