function solve({window, gap, alerts}) {
  const [winStart, winEnd] = window;
  const serviceGroups = new Map();

  for (const [service, start, end] of alerts) {
    if (start >= end || service === "") continue;
    const s = Math.max(winStart, start);
    const e = Math.min(winEnd, end);
    if (s < e) {
      if (!serviceGroups.has(service)) serviceGroups.set(service, []);
      serviceGroups.get(service).push([s, e]);
    }
  }

  const result = [];
  for (const [service, intervals] of serviceGroups.entries()) {
    // Sort intervals by start time
    intervals.sort((a, b) => a[0] - b[0]);
    
    const merged = [];
    if (intervals.length > 0) {
      let [currS, currE] = intervals[0];
      for (let i = 1; i < intervals.length; i++) {
        const [nextS, nextE] = intervals[i];
        if (nextS <= currE + gap) {
          currE = Math.max(currE, nextE);
        } else {
          merged.push([currS, currE]);
          [currS, currE] = [nextS, nextE];
        }
      }
      merged.push([currS, currE]);
    }

    for (const [mS, mE] of merged) {
      let totalDown = 0;
      for (const [s, e] of intervals) {
        const overlapS = Math.max(mS, s);
        const overlapE = Math.min(mE, e);
        if (overlapS < overlapE) {
          totalDown += (overlapE - overlapS);
        }
      }
      result.push({
        service,
        start: mS,
        end: mE,
        down: totalDown
      });
    }
  }

  result.sort((a, b) => {
    if (a.start !== b.start) return a.start - b.start;
    if (a.service !== b.service) return a.service < b.service ? -1 : 1;
    return a.end - b.end;
  });

  return result;
}