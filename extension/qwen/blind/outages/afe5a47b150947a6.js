function solve(input) {
  const { window: [winStart, winEnd], gap, alerts } = input;
  
  // Filter alerts that have a non-empty intersection with the window
  // Intersection is [max(alert.start, winStart), min(alert.end, winEnd))
  // We only care if max(start) < min(end)
  
  const clippedAlerts = alerts.filter(([service, alertStart, alertEnd]) => {
    const start = Math.max(alertStart, winStart);
    const end = Math.min(alertEnd, winEnd);
    return start < end;
  });

  // Group by service
  const grouped = new Map();
  
  for (const [service, alertStart, alertEnd] of clippedAlerts) {
    if (!grouped.has(service)) {
      grouped.set(service, []);
    }
    grouped.get(service).push([alertStart, alertEnd]);
  }

  const result = [];

  // Process each service group
  for (const [service, periods] of grouped) {
    // Sort periods by start time
    periods.sort((a, b) => a[0] - b[0]);
    
    // Merge overlapping or close periods into incidents
    const incidents = [];
    let currentIncidentStart = null;
    let currentIncidentEnd = null;
    let currentIncidentDown = 0;

    for (const [start, end] of periods) {
      if (currentIncidentStart === null) {
        // Start a new incident
        currentIncidentStart = start;
        currentIncidentEnd = end;
        currentIncidentDown = end - start;
      } else {
        // Check if this period overlaps or is close enough to the current incident
        const timeSinceLastEnd = start - currentIncidentEnd;
        
        if (timeSinceLastEnd <= gap) {
          // Merge with current incident
          currentIncidentEnd = Math.max(currentIncidentEnd, end);
          // Add duration of this period, but subtract the quiet time between last end and this start
          const overlapWithCurrent = Math.min(end, currentIncidentEnd) - currentIncidentStart;
          // Actually simpler: add (end - start), then subtract the gap that was already counted as downtime?
          // No, we need to recalculate total down time.
          // Total span is from currentIncidentStart to currentIncidentEnd.
          // Total down is Span - QuietTime.
          // Or simply: add (end - start) then subtract the gap between currentIncidentEnd and start?
          // Wait, if we merge, the quiet time between currentIncidentEnd and start becomes downtime covered.
          // So newDown = oldDown + (end - start) - (start - currentIncidentEnd).
          // Which simplifies to: oldDown + end - currentIncidentEnd.
          currentIncidentDown = currentIncidentDown + (end - currentIncidentEnd);
        } else {
          // Close the current incident and start a new one
          incidents.push([currentIncidentStart, currentIncidentEnd, currentIncidentDown]);
          
          currentIncidentStart = start;
          currentIncidentEnd = end;
          currentIncidentDown = end - start;
        }
      }
    }
    
    // Push the last incident
    if (currentIncidentStart !== null) {
      incidents.push([currentIncidentStart, currentIncidentEnd, currentIncidentDown]);
    }

    for (const [start, end, down] of incidents) {
      result.push({ service, start, end, down });
    }
  }

  // Sort the final report: ascending by start, then ASCII service ID, then end
  result.sort((a, b) => {
    if (a.start !== b.start) return a.start - b.start;
    if (a.service !== b.service) return a.service < b.service ? -1 : 1;
    return a.end - b.end;
  });

  return result;
}