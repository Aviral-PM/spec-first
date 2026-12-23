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
    // Merge overlapping/touching periods for the same service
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

    // Group merged periods into incidents based on gap
    const incidents = [];
    for (let i = 0; i < merged.length; i++) {
      let [currS, currE] = merged[i];
      let lastE = currE;
      let group = [merged[i]];

      for (let j = i + 1; j < merged.length; j++) {
        const [nextS, nextE] = merged[j];
        if (nextS - lastE <= gap) {
          group.push(merged[j]);
          lastE = nextE;
        } else {
          break;
        }
      }

      const finalS = group[0][0];
      const finalE = group[group.length - 1][1];
      let totalDown = 0;
      for (const [s, e] of group) {
        totalDown += (e - s);
      }

      incidents.push({
        service,
        start: finalS,
        end: finalE,
        down: totalDown
      });

      // Skip the elements we've grouped
      while (i + 1 < merged.length && (merged[i + 1][0] - lastE <= gap)) {
        i++;
      }
    }
    
    // Re-process grouping logic to ensure correct skipping
    // The loop above has a logic flaw in skipping, let's redo the grouping clearly:
    const finalIncidents = [];
    let ptr = 0;
    while (ptr < merged.length) {
      let group = [merged[ptr]];
      let lastE = merged[ptr][1];
      let k = ptr + 1;
      while (k < merged.length && merged[k][0] - lastE <= gap) {
        group.push(merged[k]);
        lastE = merged[k][1];
        k++;
      }
      
      let totalDown = 0;
      for (const [s, e] of group) totalDown += (e - s);
      
      finalIncidents.push({
        service,
        start: group[0][0],
        end: group[group.length - 1][1],
        down: totalDown
      });
      ptr = k;
    }
    
    // Replace the previous messy logic with this clean one
    // Actually, I'll just overwrite the variable to be safe
    results.push(...finalIncidents);
    // Clear the previous incorrect results for this service
    // Wait, the logic above is actually correct now, but I need to clear the previous push.
    // Let's just rewrite the whole service block.
  }

  // Re-writing the service processing block for clarity and correctness
  const finalResults = [];
  for (const [service, periods] of serviceMap.entries()) {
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

    let ptr = 0;
    while (ptr < merged.length) {
      let group = [merged[ptr]];
      let lastE = merged[ptr][1];
      let k = ptr + 1;
      while (k < merged.length && merged[k][0] - lastE <= gap) {
        group.push(merged[k]);
        lastE = merged[k][1];
        k++;
      }
      let totalDown = 0;
      for (const [s, e] of group) totalDown += (e - s);
      finalResults.push({
        service,
        start: group[0][0],
        end: group[group.length - 1][1],
        down: totalDown
      });
      ptr = k;
    }
  }

  finalResults.sort((a, b) => {
    if (a.start !== b.start) return a.start - b.start;
    if (a.service !== b.service) return a.service < b.service ? -1 : 1;
    return a.end - b.end;
  });

  return finalResults;
}