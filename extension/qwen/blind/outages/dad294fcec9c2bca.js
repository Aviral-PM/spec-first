function solve(input) {
  const { window: [winStart, winEnd], gap, alerts } = input;
  
  // Filter alerts that have a non-empty intersection with the window
  // Intersection is [max(alertStart, winStart), min(alertEnd, winEnd))
  // We only care if max < min (non-empty)
  const clippedAlerts = alerts
    .filter(([service, alertStart, alertEnd]) => {
      if (alertStart >= alertEnd) return false; // Ignore reversed or zero-length alerts
      const start = Math.max(alertStart, winStart);
      const end = Math.min(alertEnd, winEnd);
      return start < end; // Non-empty intersection
    })
    .map(([service, alertStart, alertEnd]) => {
      const start = Math.max(alertStart, winStart);
      const end = Math.min(alertEnd, winEnd);
      return [service, start, end];
    });

  if (clippedAlerts.length === 0) {
    return [];
  }

  // Sort by start time, then service ID, then end time to ensure deterministic processing order
  clippedAlerts.sort((a, b) => {
    if (a[1] !== b[1]) return a[1] - b[1];
    if (a[0] !== b[0]) return a[0].localeCompare(b[0]);
    return a[2] - b[2];
  });

  // Merge overlapping or gap-adjacent intervals per service
  const incidents = [];
  let currentService = null;
  let currentStart = -1;
  let currentEnd = -1;
  let currentDown = 0;

  for (const [service, start, end] of clippedAlerts) {
    if (currentService === null || service !== currentService) {
      // New service or first alert for this service
      if (currentService !== null && incidents.length > 0) {
        // Push previous incident if it exists (shouldn't happen due to sort, but safety)
        incidents.push({ service: currentService, start: currentStart, end: currentEnd, down: currentDown });
      }
      currentService = service;
      currentStart = start;
      currentEnd = end;
      currentDown = end - start;
    } else {
      // Same service
      if (start <= currentEnd) {
        // Overlapping or touching intervals: merge immediately
        currentEnd = Math.max(currentEnd, end);
        // Down time increases by the new part not already covered
        const overlapStart = currentEnd;
        const newPart = end - overlapStart;
        if (newPart > 0) {
          currentDown += newPart;
        }
      } else {
        // Gap between intervals
        const gapTime = start - currentEnd;
        if (gapTime <= gap) {
          // Within allowed gap, merge into same incident
          currentEnd = end;
          currentDown += (end - start);
        } else {
          // Exceeds gap, close current incident and start new one
          incidents.push({ service: currentService, start: currentStart, end: currentEnd, down: currentDown });
          currentStart = start;
          currentEnd = end;
          currentDown = end - start;
        }
      }
    }
  }

  // Push the last incident
  if (currentService !== null) {
    incidents.push({ service: currentService, start: currentStart, end: currentEnd, down: currentDown });
  }

  // Sort final result by start, then service ID, then end
  incidents.sort((a, b) => {
    if (a.start !== b.start) return a.start - b.start;
    if (a.service !== b.service) return a.service.localeCompare(b.service);
    return a.end - b.end;
  });

  return incidents;
}