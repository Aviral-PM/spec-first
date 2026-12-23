function solve(input) {
  const { window, gap, alerts } = input;
  const [winStart, winEnd] = window;

  const serviceMap = new Map();

  for (const [service, start, end] of alerts) {
    if (start >= end) continue;
    const s = Math.max(winStart, start);
    const e = Math.min(winEnd, end);
    if (s >= e) continue;

    if (!serviceMap.has(service)) serviceMap.set(service, []);
    serviceMap.get(service).push([s, e]);
  }

  const results = [];

  for (const [service, periods] of serviceMap.entries()) {
    // Sort by start, then end
    periods.sort((a, b) => a[0] - b[0] || a[1] - b[1]);

    const merged = [];
    if (periods.length > 0) {
      let [currStart, currEnd] = periods[0];
      for (let i = 1; i < periods.length; i++) {
        const [nextStart, nextEnd] = periods[i];
        if (nextStart <= currEnd) {
          currEnd = Math.max(currEnd, nextEnd);
        } else {
          merged.push([currStart, currEnd]);
          [currStart, currEnd] = [nextStart, nextEnd];
        }
      }
      merged.push([currStart, currEnd]);
    }

    const incidents = [];
    for (let i = 0; i < merged.length; i++) {
      let [groupStart, groupEnd] = merged[i];
      let j = i + 1;
      while (j < merged.length && merged[j][0] - groupEnd <= gap) {
        groupEnd = Math.max(groupEnd, merged[j][1]);
        j++;
      }
      
      let totalDown = 0;
      for (let k = i; k < j; k++) {
        totalDown += (merged[k][1] - merged[k][0]);
      }

      incidents.push({
        service,
        start: groupStart,
        end: groupEnd,
        down: totalDown
      });
      
      if (j > i + 1) {
        // This logic is handled by the loop naturally, but we need to skip 
        // processed merged segments that were joined.
        // However, the standard way to handle this is to find the next 
        // start that is > groupEnd + gap.
      }
      
      // Correcting the grouping logic to ensure we don't double count 
      // but also don't miss joined segments.
      // The loop above actually needs to skip the joined ones.
      // Let's refine the grouping:
    }

    // Re-implementing grouping correctly
    const finalIncidents = [];
    let ptr = 0;
    while (ptr < merged.length) {
      let [start, end] = merged[ptr];
      let lastEnd = end;
      let currentIdx = ptr;
      
      while (currentIdx + 1 < merged.length && merged[currentIdx + 1][0] - lastEnd <= gap) {
        currentIdx++;
        lastEnd = Math.max(lastEnd, merged[currentIdx][1]);
      }
      
      let down = 0;
      for (let k = ptr; k <= currentIdx; k++) {
        down += (merged[k][1] - merged[k][0]);
      }
      
      finalIncidents.push({
        service,
        start,
        end: lastEnd,
        down
      });
      
      ptr = currentIdx + 1;
    }
    
    // The above loop logic has a flaw: 'start' should be the start of the first 
    // segment in the group, and 'end' the end of the last.
    // Let's fix:
    const fixedIncidents = [];
    let p = 0;
    while (p < merged.length) {
      let groupStart = merged[p][0];
      let groupEnd = merged[p][1];
      let lastIdx = p;
      
      for (let k = p + 1; k < merged.length; k++) {
        if (merged[k][0] - groupEnd <= gap) {
          groupEnd = Math.max(groupEnd, merged[k][1]);
          lastIdx = k;
        } else {
          break;
        }
      }
      
      let totalDown = 0;
      for (let k = p; k <= lastIdx; k++) {
        totalDown += (merged[k][1] - merged[k][0]);
      }
      
      fixedIncidents.push({
        service,
        start: groupStart,
        end: groupEnd,
        down: totalDown
      });
      p = lastIdx + 1;
    }
    
    results.push(...fixedIncidents);
  }

  results.sort((a, b) => {
    if (a.start !== b.start) return a.start - b.start;
    if (a.service !== b.service) return a.service < b.service ? -1 : 1;
    return a.end - b.end;
  });

  return results;
}