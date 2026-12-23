function solve(input) {
  const { window: [winStart, winEnd], gap, alerts } = input;
  
  // Filter and normalize alerts
  let validAlerts = [];
  for (const alert of alerts) {
    if (!Array.isArray(alert) || alert.length !== 3) continue;
    const [service, aStart, aEnd] = alert;
    
    // Validate service ID: nonempty ASCII alphanumeric
    if (typeof service !== 'string' || service.length === 0) continue;
    if (!/^[a-zA-Z0-9]+$/.test(service)) continue;
    
    // Validate times: integers, start < end, positive length
    const s = Number(aStart);
    const e = Number(aEnd);
    if (Number.isInteger(s) && Number.isInteger(e) && s < e && e - s > 0) {
      validAlerts.push({ service, start: s, end: e });
    }
  }

  // Filter alerts to be within the window [winStart, winEnd)
  // Intersection of [aStart, aEnd) and [winStart, winEnd)
  const clippedAlerts = validAlerts.filter(a => {
    const interStart = Math.max(a.start, winStart);
    const interEnd = Math.min(a.end, winEnd);
    return interStart < interEnd;
  });

  // Group by service
  const groups = new Map();
  for (const alert of clippedAlerts) {
    if (!groups.has(alert.service)) {
      groups.set(alert.service, []);
    }
    groups.get(alert.service).push({ start: alert.start, end: alert.end });
  }

  const result = [];

  for (const [service, incidents] of groups) {
    // Sort incidents by start time
    incidents.sort((a, b) => a.start - b.start);

    // Merge overlapping or gap-connected intervals
    let mergedIncidents = [];
    let current = incidents[0];

    for (let i = 1; i < incidents.length; i++) {
      const next = incidents[i];
      
      // Check if there is a gap larger than 'gap' between current.end and next.start
      // The quiet time is next.start - current.end.
      // If quiet time <= gap, we can merge.
      if (next.start - current.end <= gap) {
        // Merge: extend the end if necessary
        if (next.end > current.end) {
          current.end = next.end;
        }
      } else {
        // Push current and start a new one
        mergedIncidents.push(current);
        current = next;
      }
    }
    // Push the last one
    mergedIncidents.push(current);

    // Calculate total down time (sum of lengths)
    let totalDown = 0;
    for (const inc of mergedIncidents) {
      totalDown += inc.end - inc.start;
    }

    // Build incident objects
    for (const inc of mergedIncidents) {
      result.push({
        service,
        start: inc.start,
        end: inc.end,
        down: totalDown
      });
    }
  }

  // Sort the final report: by start, then service (ASCII), then end
  result.sort((a, b) => {
    if (a.start !== b.start) return a.start - b.start;
    if (a.service !== b.service) return a.service.localeCompare(b.service);
    return a.end - b.end;
  });

  return result;
}