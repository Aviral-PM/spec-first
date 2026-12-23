function solve(input) {
  const { window: [winStart, winEnd], gap, alerts } = input;
  
  // Filter valid alerts: non-empty, start < end, and within the window (start >= winStart, end <= winEnd)
  // Note: The problem says "Only count the part inside the window". 
  // We need to clip the intervals to [winStart, winEnd] first.
  // An alert is relevant if its clipped version has positive length.
  
  const validAlerts = [];
  
  for (const alert of alerts) {
    if (!Array.isArray(alert) || alert.length !== 3) continue;
    const [service, rawStart, rawEnd] = alert;
    
    // Validate service ID: nonempty ASCII alphanumeric
    if (typeof service !== 'string' || service.length === 0) continue;
    if (!/^[a-zA-Z0-9]+$/.test(service)) continue;
    
    // Validate times are integers and rawStart < rawEnd
    const start = Number(rawStart);
    const end = Number(rawEnd);
    if (Number.isInteger(start) && Number.isInteger(end) && start >= winStart && end <= winEnd) {
      if (start >= end) continue; // Ignore zero-length or reversed alerts
      
      // Clip to window boundaries just in case, though the check above ensures they are within.
      // Actually, the input might have alerts that partially overlap or are outside.
      // The problem says "Only count the part inside the window".
      // So we must clip [rawStart, rawEnd] to [winStart, winEnd].
      
      let clippedStart = Math.max(start, winStart);
      let clippedEnd = Math.min(end, winEnd);
      
      if (clippedStart < clippedEnd) {
        validAlerts.push([service, clippedStart, clippedEnd]);
      }
    } else if (start >= winStart && end <= winEnd) {
       // This branch is covered by the first if.
       // What if start < winStart or end > winEnd? We need to clip.
       // Let's re-evaluate the logic for clipping generally.
    }
  }

  // Re-doing the filtering and clipping logic more robustly:
  const clippedAlerts = [];
  for (const alert of alerts) {
    if (!Array.isArray(alert) || alert.length !== 3) continue;
    const [service, rawStart, rawEnd] = alert;
    
    if (typeof service !== 'string' || service.length === 0) continue;
    if (!/^[a-zA-Z0-9]+$/.test(service)) continue;
    
    const start = Number(rawStart);
    const end = Number(rawEnd);
    
    // Clip to window
    let clippedStart = Math.max(start, winStart);
    let clippedEnd = Math.min(end, winEnd);
    
    if (clippedStart < clippedEnd) {
      clippedAlerts.push([service, clippedStart, clippedEnd]);
    }
  }

  // Group by service
  const groups = new Map();
  
  for (const [service, start, end] of clippedAlerts) {
    if (!groups.has(service)) {
      groups.set(service, []);
    }
    groups.get(service).push([start, end]);
  }

  const result = [];

  for (const service of groups.keys()) {
    const intervals = groups.get(service);
    
    // Sort intervals by start time
    intervals.sort((a, b) => a[0] - b[0]);
    
    // Merge intervals based on 'gap'
    let merged = [];
    if (intervals.length > 0) {
      let current = intervals[0];
      
      for (let i = 1; i < intervals.length; i++) {
        const next = intervals[i];
        
        // Check if there is a gap between current end and next start
        // Gap condition: quiet time <= gap.
        // Quiet time = next.start - current.end.
        // If next.start - current.end <= gap, they can be merged.
        
        const diff = next[0] - current[1];
        
        if (diff <= gap) {
          // Merge: extend the end of current to max(current.end, next.end)
          current[1] = Math.max(current[1], next[1]);
        } else {
          // Push current and start new
          merged.push([...current]);
          current = [...next];
        }
      }
      merged.push(current);
    }

    // Construct the report items for this service
    for (const [start, end] of merged) {
      // Calculate 'down': minutes actually covered. Since we merged based on gap <= allowed quiet time,
      // the resulting intervals in 'merged' represent continuous downtime blocks where no quiet period > gap existed.
      // However, the problem says "down counts only minutes actually covered, once each".
      // In our merging logic, if we have [1, 5] and [6, 10] with gap=1, we merge to [1, 10].
      // The quiet time is 1 (minute 5). If gap >= 1, we consider it continuous.
      // The duration of the merged block [1, 10] is 9 minutes. This represents the total downtime.
      const down = end - start;
      
      result.push({ service, start, end, down });
    }
  }

  // Sort the final report: by start (asc), then service (ASCII asc), then end (asc)
  result.sort((a, b) => {
    if (a.start !== b.start) return a.start - b.start;
    if (a.service !== b.service) return a.service.localeCompare(b.service);
    return a.end - b.end;
  });

  return result;
}