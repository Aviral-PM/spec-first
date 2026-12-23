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
      
      let downTime = 0;
      for (let k = i; k < j; k++) {
        downTime += (merged[k][1] - merged[k][0]);
      }

      incidents.push({
        service,
        start: groupStart,
        end: groupEnd,
        down: downTime
      });
      
      if (j > i + 1) {
        // This is a logic check: the loop will naturally skip 
        // processed items because we only care about the final grouping.
        // However, to avoid re-processing, we need to ensure the outer 
        // loop doesn't re-process. But since we need to group, 
        // we'll just process the merged list once.
      }
    }

    // Re-calculating incidents correctly to avoid overlapping logic
    const finalIncidents = [];
    let ptr = 0;
    while (ptr < merged.length) {
      let [s, e] = merged[ptr];
      let lastEnd = e;
      let currentGroup = [ptr];
      
      for (let k = ptr + 1; k < merged.length; k++) {
        if (merged[k][0] - lastEnd <= gap) {
          lastEnd = Math.max(lastEnd, merged[k][1]);
          currentGroup.push(k);
        } else {
          break;
        }
      }
      
      let totalDown = 0;
      for (const idx of currentGroup) {
        totalDown += (merged[idx][1] - merged[idx][0]);
      }
      
      finalIncidents.push({
        service,
        start: merged[currentGroup[0]][0],
        end: lastEnd,
        down: totalDown
      });
      
      ptr = currentGroup[currentGroup.length - 1] + 1;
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