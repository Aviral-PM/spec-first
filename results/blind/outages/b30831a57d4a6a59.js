function solve(input) {
  const { window: [winStart, winEnd], gap, alerts } = input;
  
  // Filter valid alerts: non-empty service ID, start < end, and strictly inside the window
  // Note: The problem says "Only count the part inside the window". 
  // However, it also says "drop empty intersections". 
  // If an alert is completely outside the window, its intersection is empty.
  // If an alert partially overlaps, we clip it.
  // But the grouping logic ("group outages into one incident") usually implies we first find all relevant alerts.
  // Let's interpret "Only count the part inside the window" as clipping the intervals to [winStart, winEnd].
  // And "drop empty intersections" means if an alert has no overlap with the window, ignore it.
  
  const validAlerts = [];
  for (const alert of alerts) {
    const [service, s, e] = alert;
    if (!service || typeof service !== 'string' || service.length === 0) continue;
    if (s >= e) continue; // Ignore zero-length or reversed
    
    // Clip to window
    const clipStart = Math.max(s, winStart);
    const clipEnd = Math.min(e, winEnd);
    
    // Drop empty intersections
    if (clipStart < clipEnd) {
      validAlerts.push([service, clipStart, clipEnd]);
    }
  }

  // Group by service
  const grouped = new Map();
  for (const [service, s, e] of validAlerts) {
    if (!grouped.has(service)) {
      grouped.set(service, []);
    }
    grouped.get(service).push([s, e]);
  }

  // Process each service to merge intervals based on 'gap'
  const result = [];
  
  for (const [service, intervals] of grouped) {
    // Sort intervals by start time
    intervals.sort((a, b) => a[0] - b[0]);
    
    const incidents = [];
    let currentIncident = null;
    
    for (const [s, e] of intervals) {
      if (currentIncident === null) {
        // Start new incident
        currentIncident = { service, start: s, end: e, down: 0 };
      } else {
        // Check if this interval overlaps or is close enough to the last one in current incident
        const lastEnd = currentIncident.end;
        const distance = s - lastEnd;
        
        if (distance <= gap) {
          // Merge: extend end, but don't simply add duration because of potential gaps inside
          // We need to recalculate 'down' later or track covered minutes.
          // Since intervals might overlap, we can't just sum durations.
          // Strategy: Collect all merged intervals and calculate total coverage at the end.
          currentIncident.end = Math.max(currentIncident.end, e);
        } else {
          // Push current incident and start a new one
          incidents.push(currentIncident);
          currentIncident = { service, start: s, end: e, down: 0 };
        }
      }
    }
    
    if (currentIncident !== null) {
      incidents.push(currentIncident);
    }
    
    // Calculate 'down' for each incident by summing the lengths of non-overlapping intervals
    // within that incident's span.
    for (const inc of incidents) {
      const [service, start, end] = [inc.start, inc.end];
      let down = 0;
      
      // Extract and sort intervals belonging to this incident again to handle overlaps correctly
      const incidentIntervals = [];
      for (const [s, e] of intervals) {
        if (s >= start && e <= end) {
          incidentIntervals.push([s, e]);
        }
      }
      incidentIntervals.sort((a, b) => a[0] - b[0]);
      
      // Merge overlapping intervals to find total coverage
      let mergedStart = null;
      let mergedEnd = null;
      const mergedList = [];
      
      for (const [s, e] of incidentIntervals) {
        if (mergedStart === null) {
          mergedStart = s;
          mergedEnd = e;
        } else if (s <= mergedEnd) {
          // Overlap or touch
          mergedEnd = Math.max(mergedEnd, e);
        } else {
          // Gap larger than 0 within the incident context? 
          // Actually, we grouped by 'gap'. If s > lastEnd + gap, we would have started a new incident.
          // So here, s <= mergedEnd is guaranteed if we strictly followed the gap logic?
          // Wait, the grouping logic was: if distance <= gap, merge.
          // So if we are in the same incident, the gap between the *last added interval* and *current* is <= gap.
          // However, there might be overlaps.
          // The condition `s <= mergedEnd` handles overlaps.
          // If `s > mergedEnd`, it means there is a gap between the current merged block and this new interval.
          // But our grouping logic ensured that `s - lastIntervalEnd <= gap`.
          // It does NOT ensure `s <= mergedEnd`. 
          // Example: Gap=5. Intervals [0, 2], [3, 5], [6, 8]. 
          // 0->2 (len 2). Next 3: 3-2=1 <= 5. Merge -> [0, 5].
          // Next 6: 6-5=1 <= 5. Merge -> [0, 8].
          // Example 2: Gap=5. Intervals [0, 2], [4, 6], [7, 9].
          // 0->2. Next 4: 4-2=2 <= 5. Merge -> [0, 6].
          // Next 7: 7-6=1 <= 5. Merge -> [0, 9].
          // Example 3: Gap=1. Intervals [0, 2], [3, 4], [6, 8].
          // 0->2. Next 3: 3-2=1 <= 1. Merge -> [0, 4].
          // Next 6: 6-4=2 > 1. New incident.
          
          // So yes, if we are iterating through sorted intervals and the gap condition holds for consecutive original intervals,
          // the resulting merged interval will be contiguous in terms of "gap <= X".
          // However, overlaps can make `s > mergedEnd` impossible IF we strictly merge.
          // Wait, if I have [0, 10] and [2, 3]. Sorted: [0, 10], [2, 3].
          // First: [0, 10]. Last end = 10.
          // Second: s=2. 2 - 10 = -8 <= gap. Merge -> end = max(10, 3) = 10.
          // So `s` is always <= `mergedEnd` if the previous interval ended after `s`.
          // The only case where `s > mergedEnd` is if there was a gap between intervals that we decided to bridge?
          // No, if there was a gap > 0, and it was <= originalGap, we merge.
          // If s > mergedEnd, it implies s > lastIntervalEnd (since mergedEnd >= lastIntervalEnd).
          // So s - lastIntervalEnd > 0.
          // But our logic checked `s - lastIntervalEnd <= gap`.
          // So if `s > lastIntervalEnd`, then `gap >= s - lastIntervalEnd`.
          // Thus, we should have merged them.
          // Therefore, in a correctly grouped incident, the union of intervals is contiguous?
          // No. Consider Gap=5. Intervals [0, 2], [4, 6]. 
          // 0->2. Next 4. 4-2=2 <= 5. Merge -> [0, 6]. Contiguous.
          // Consider Gap=5. Intervals [0, 2], [3, 5], [7, 9].
          // 0->2. Next 3. 3-2=1 <= 5. Merge -> [0, 5].
          // Next 7. 7-5=2 <= 5. Merge -> [0, 9]. Contiguous.
          // It seems if we merge whenever `s <= lastEnd + gap`, the resulting union is a single contiguous block?
          // Yes, because there are no gaps > `gap` between any adjacent intervals in the sorted list that belong to the same group.
          // And since we process in order, if there was a gap between interval A and B (A.end < B.start),
          // and B.start - A.end <= gap, then they are connected.
          // So the total 'down' for an incident is simply `incident.end - incident.start`.
          // UNLESS... wait. 
          // What if intervals are [0, 5] and [2, 3]? Union is [0, 5]. Down = 5. Correct.
          // What if intervals are [0, 2] and [4, 6] with gap=1?
          // 4-2 = 2 > 1. They would be separate incidents.
          // So yes, within a single incident generated by this logic, the time span is fully covered?
          // Let's re-read carefully: "group outages into one incident whenever the quiet time between them is at most gap".
          // Quiet time = s - lastEnd.
          // If s - lastEnd <= gap, they are connected.
          // This implies there is no silence longer than 'gap' between any two intervals in the chain.
          // Does this mean the union is contiguous?
          // Example: Gap=5. [0, 2], [4, 6]. Quiet = 2 <= 5. Connected. Union [0, 6]. No holes.
          // Example: Gap=5. [0, 2], [3, 5], [7, 9]. 
          // 0->2 (quiet 0). 2->3 (quiet 1 <= 5). 5->7 (quiet 2 <= 5). Connected. Union [0, 9].
          // It seems the union is always contiguous if we define "connected" as `s <= lastEnd + gap`.
          // Wait, what if intervals are [0, 10] and [2, 3]? 
          // Sorted: [0, 10], [2, 3].
          // 2 - 10 = -8. Connected. Union [0, 10].
          // So yes, the total duration is `end - start`.
          // BUT, we must be careful about "excluding all quiet gaps".
          // If the logic guarantees no quiet gap > 0 inside the incident, then `down = end - start`.
          // Is it possible to have a quiet gap of exactly 0? Yes, touching intervals. That's not a gap.
          // Is it possible to have a quiet gap > 0 but <= gap? Yes.
          // The requirement says: "down counts only minutes actually covered, once each, excluding all quiet gaps."
          // If there is a quiet gap of size G (where 0 < G <= gap), should we exclude it from 'down'?
          // The definition of an incident is that the quiet time between them is AT MOST gap.
          // It does NOT say "quiet time must be zero".
          // So if I have [0, 2] and [5, 7] with gap=3.
          // Quiet = 3. Incident formed. Span [0, 7].
          // Down should be (2-0) + (7-5) = 4. Not 7.
          // My previous deduction that "union is contiguous" was WRONG because I assumed `s <= lastEnd`.
          // The condition is `s <= lastEnd + gap`. It allows `s > lastEnd`.
          // So we MUST calculate the actual covered duration by merging intervals and summing lengths.
          
          // Recalculate down properly:
          let tempStart = null;
          let tempEnd = null;
          let currentDown = 0;
          
          for (const [s, e] of incidentIntervals) {
            if (tempStart === null) {
              tempStart = s;
              tempEnd = e;
            } else if (s <= tempEnd) {
              // Overlap or touch. Extend end.
              tempEnd = Math.max(tempEnd, e);
            } else {
              // Gap between this interval and the current merged block.
              // Since we are inside an incident, this gap must be <= originalGap.
              // But we need to exclude it from 'down'.
              currentDown += (tempEnd - tempStart);
              tempStart = s;
              tempEnd = e;
            }
          }
          if (tempStart !== null) {
            currentDown += (tempEnd - tempStart);
          }
          
          inc.down = currentDown;
        }
      }
      
      // Sort incidents by start, then service, then end? 
      // The outer loop sorts services. But we need to sort the final report.
      // We will collect all incidents and sort them at the end.
      result.push(inc);
    }
  }

  // Final sorting: start (asc), service (ASCII asc),