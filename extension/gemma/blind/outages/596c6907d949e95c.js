function solve(input) {
  const { window, gap, alerts } = input;
  const [winStart, winEnd] = window;
  const results = [];

  const serviceMap = new Map();

  for (const [service, start, end] of alerts) {
    if (start >= end) continue;
    const s = Math.max(winStart, start);
    const e = Math.min(winEnd, end);
    if (s >= e) continue;

    if (!serviceMap.has(service)) serviceMap.set(service, []);
    serviceMap.get(service).push([s, e]);
  }

  for (const [service, periods] of serviceMap.entries()) {
    // Merge overlapping/touching intervals for the same service
    const sorted = periods.sort((a, b) => a[0] - b[0]);
    const merged = [];
    if (sorted.length > 0) {
      let [currS, currE] = sorted[0];
      for (let i = 1; i < sorted.length; i++) {
        const [nextS, nextE] = sorted[i];
        if (nextS <= currE) {
          currE = Math.max(currE, nextE);
        } else {
          merged.push([currS, currE]);
          [currS, currE] = [nextS, nextE];
        }
      }
      merged.push([currS, currE]);
    }

    // Group by gap
    const incidents = [];
    for (let i = 0; i < merged.length; i++) {
      let [s, e] = merged[i];
      let j = i + 1;
      while (j < merged.length && merged[j][0] - e <= gap) {
        const [nextS, nextE] = merged[j];
        e = Math.max(e, nextE);
        j++;
      }
      
      let downTime = 0;
      // Calculate down time by summing individual merged segments in this group
      // We need to re-iterate the segments that belong to this group
      let k = i;
      while (k < j) {
        downTime += (merged[k][1] - merged[k][0]);
        k++;
      }

      incidents.push({
        service,
        start: s,
        end: e,
        down: downTime
      });
      
      if (j === merged.length + 1) {
        // This is handled by the outer loop logic implicitly, 
        // but we need to skip the processed indices.
        // Actually, the standard way to do this is to find the group first.
      }
      
      // Correcting the grouping logic to skip processed
      let groupEnd = j;
      // The loop will naturally continue from i+1, but we need to skip to groupEnd
      // Let's rewrite the grouping slightly for clarity.
    }
    
    // Re-writing grouping to be cleaner
    const finalIncidents = [];
    let ptr = 0;
    while (ptr < merged.length) {
      let [currS, currE] = merged[ptr];
      let lastIdx = ptr;
      for (let k = ptr + 1; k < merged.length; k++) {
        if (merged[k][0] - currE <= gap) {
          currE = Math.max(currE, merged[k][1]);
          lastIdx = k;
        } else {
          break;
        }
      }
      
      let totalDown = 0;
      for (let k = ptr; k <= lastIdx; k++) {
        totalDown += (merged[k][1] - merged[k][0]);
      }
      
      finalIncidents.push({
        service,
        start: currS,
        end: currE,
        down: totalDown
      });
      ptr = lastIdx + 1;
    }
    
    results.push(...finalIncidents);
  }

  results.sort((a, b) => {
    if (a.start !== b.start) return a.start - b.start;
    if (a.service !== b.service) return a.service < b.service ? -1 : 1;
    return a.end - b.end;
  });

  return results;
}