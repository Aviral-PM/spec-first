function solve({window, gap, alerts}) {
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
    // Sort periods by start time
    periods.sort((a, b) => a[0] - b[0]);

    // Merge overlapping or touching periods first
    const merged = [];
    if (periods.length > 0) {
      let [currS, currE] = periods[0];
      for (let i = 1; i < periods.length; i++) {
        const [nextS, nextE] = periods[i];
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
    if (merged.length > 0) {
      let currentIncident = [merged[0]];
      for (let i = 1; i < merged.length; i++) {
        const prevEnd = currentIncident[currentIncident.length - 1][1];
        const [nextS, nextE] = merged[i];
        
        if (nextS - prevEnd <= gap) {
          currentIncident[currentIncident.length - 1][1] = Math.max(currentIncident[currentIncident.length - 1][1], nextE);
          // Note: The logic above actually needs to extend the end of the last segment
          // Since they are merged, we just update the end of the last segment.
          // Correction:
          currentIncident[currentIncident.length - 1][1] = Math.max(currentIncident[currentIncident.length - 1][1], nextE);
          // Wait, the standard way to handle "chaining" is:
          // if (nextS - prevEnd <= gap) { currentIncident.push(merged[i]); }
          // Let's re-write this part clearly.
        }
      }
    }

    // Re-doing the grouping logic correctly:
    const finalGroups = [];
    if (merged.length > 0) {
      let currentGroup = [merged[0]];
      for (let i = 1; i < merged.length; i++) {
        const prevEnd = currentGroup[currentGroup.length - 1][1];
        const [nextS, nextE] = merged[i];
        if (nextS - prevEnd <= gap) {
          currentGroup.push(merged[i]);
        } else {
          finalGroups.push(currentGroup);
          currentGroup = [merged[i]];
        }
      }
      finalGroups.push(currentGroup);
    }

    for (const group of finalGroups) {
      const start = group[0][0];
      const end = group[group.length - 1][1];
      let totalDown = 0;
      for (const [s, e] of group) {
        totalDown += (e - s);
      }
      results.push({
        service,
        start,
        end,
        down: totalDown
      });
    }
  }

  results.sort((a, b) => {
    if (a.start !== b.start) return a.start - b.start;
    if (a.service !== b.service) return a.service < b.service ? -1 : 1;
    return a.end - b.end;
  });

  return results;
}