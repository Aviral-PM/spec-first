function solve(input) {
  const { window, gap, alerts } = input;
  const [winStart, winEnd] = window;
  
  // Filter and normalize alerts: remove invalid ones (zero length, reversed, outside window intersection)
  const validAlerts = [];
  for (const alert of alerts) {
    const [service, aStart, aEnd] = alert;
    if (!service || typeof service !== 'string' || !/^[a-zA-Z0-9]+$/.test(service)) continue;
    if (aStart >= aEnd) continue; // Zero length or reversed
    
    // Calculate intersection with window [winStart, winEnd)
    const interStart = Math.max(aStart, winStart);
    const interEnd = Math.min(aEnd, winEnd);
    
    if (interStart < interEnd) {
      validAlerts.push([service, interStart, interEnd]);
    }
  }

  // Group by service
  const services = new Map();
  for (const [service, start, end] of validAlerts) {
    if (!services.has(service)) {
      services.set(service, []);
    }
    services.get(service).push({ start, end });
  }

  // Process each service to merge intervals based on gap
  const incidents = [];
  
  for (const [service, rawIntervals] of services) {
    // Sort by start time
    rawIntervals.sort((a, b) => a.start - b.start);
    
    // Merge intervals with gaps <= allowed gap
    let currentIncident = null;
    
    for (const interval of rawIntervals) {
      if (!currentIncident) {
        currentIncident = { service, start: interval.start, end: interval.end, down: 0 };
      } else {
        // Check if this interval overlaps or is close enough to the current incident's last segment
        // The condition "quiet time between them is at most gap" means:
        // If we have a sequence of merged intervals [s1, e1], [s2, e2], ...
        // The gap between e_prev and s_current must be <= gap.
        // Note: Since we sorted by start, s_current >= e_prev is possible (gap) or s_current < e_prev (overlap).
        
        const lastEnd = currentIncident.lastEnd;
        if (interval.start - lastEnd <= gap) {
          // Merge: extend the end of the current incident to include this interval
          if (interval.end > currentIncident.end) {
            currentIncident.end = interval.end;
          }
          // Calculate down time for this specific interval segment, avoiding double counting overlaps
          // We need to add the non-overlapping part of [interval.start, interval.end) relative to the already counted parts.
          // However, since we are merging chronologically and calculating 'down' as total covered minutes:
          // It's easier to track the union length.
          
          // Let's refine the approach for 'down' calculation.
          // We will build the incident by tracking the union of intervals.
          // But the requirement says "down counts only minutes actually covered, once each".
          // So we need to calculate the measure of the union of all intervals in this incident.
          
          // Re-evaluating strategy: Since N is likely small for shift reports, we can just collect all intervals
          // that belong to this incident and then compute the union length at the end.
          currentIncident.intervals.push(interval);
        } else {
          // Gap is too large, close current incident and start a new one
          incidents.push(currentIncident);
          currentIncident = { service, start: interval.start, end: interval.end, down: 0 };
          currentIncident.intervals = [interval];
        }
      }
    }
    
    if (currentIncident) {
      incidents.push(currentIncident);
    }
  }

  // Calculate 'down' for each incident by computing the measure of the union of its intervals
  const finalReport = [];
  
  for (const inc of incidents) {
    const { service, start, end, intervals } = inc;
    
    // Sort intervals again just in case logic above didn't guarantee order (it did, but safety first)
    intervals.sort((a, b) => a.start - b.start);
    
    let totalDown = 0;
    let currentStart = intervals[0].start;
    let currentEnd = intervals[0].end;
    
    for (let i = 1; i < intervals.length; i++) {
      const nextStart = intervals[i].start;
      const nextEnd = intervals[i].end;
      
      if (nextStart < currentEnd) {
        // Overlap or touch: extend currentEnd
        currentEnd = Math.max(currentEnd, nextEnd);
      } else {
        // Gap: add the length of the previous segment and start new
        totalDown += currentEnd - currentStart;
        currentStart = nextStart;
        currentEnd = nextEnd;
      }
    }
    // Add the last segment
    totalDown += currentEnd - currentStart;
    
    finalReport.push({ service, start, end: inc.end, down: totalDown });
  }

  // Sort the whole report by start, then service (ASCII), then end
  finalReport.sort((a, b) => {
    if (a.start !== b.start) return a.start - b.start;
    if (a.service !== b.service) return a.service.localeCompare(b.service);
    return a.end - b.end;
  });

  return finalReport;
}