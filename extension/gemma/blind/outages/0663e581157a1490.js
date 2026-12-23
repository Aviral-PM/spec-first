function solve(input) {
  const { window, gap, alerts } = input;
  const [winStart, winEnd] = window;
  const results = [];

  const grouped = {};
  for (const [service, start, end] of alerts) {
    if (start >= end) continue;
    const s = Math.max(start, winStart);
    const e = Math.min(end, winEnd);
    if (s >= e) continue;

    if (!grouped[service]) grouped[service] = [];
    grouped[service].push([s, e]);
  }

  for (const service in grouped) {
    const rawIntervals = grouped[service];
    // Sort by start time
    rawIntervals.sort((a, b) => a[0] - b[0] || a[1] - b[1]);

    // Merge overlapping or touching intervals first
    const merged = [];
    if (rawIntervals.length > 0) {
      let [currS, currE] = rawIntervals[0];
      for (let i = 1; i < rawIntervals.length; i++) {
        const [nextS, nextE] = rawIntervals[i];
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
      
      let totalDown = 0;
      for (let k = i; k < j; k++) {
        totalDown += (merged[k][1] - merged[k][0]);
      }

      incidents.push({
        service,
        start: s,
        end: e,
        down: totalDown
      });
      
      i = j - 1;
    }
    results.push(...incidents);
  }

  results.sort((a, b) => {
    if (a.start !== b.start) return a.start - b.start;
    if (a.service !== b.service) return a.service < b.service ? -1 : 1;
    return a.end - b.end;
  });

  return results;
}