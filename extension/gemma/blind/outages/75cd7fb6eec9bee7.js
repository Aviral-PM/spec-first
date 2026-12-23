function solve({window, gap, alerts}) {
  const [winStart, winEnd] = window;
  const serviceMap = new Map();

  for (const [service, start, end] of alerts) {
    if (start >= end || service === "") continue;
    const s = Math.max(winStart, start);
    const e = Math.min(winEnd, end);
    if (s < e) {
      if (!serviceMap.has(service)) serviceMap.set(service, []);
      serviceMap.get(service).push([s, e]);
    }
  }

  const results = [];
  for (const [service, intervals] of serviceMap.entries()) {
    const sorted = intervals.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const merged = [];
    if (sorted.length > 0) {
      let [currS, currE] = sorted[0];
      for (let i = 1; i < sorted.length; i++) {
        const [nextS, nextE] = sorted[i];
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
      for (const [s, e] of sorted) {
        const overlapS = Math.max(mS, s);
        const overlapE = Math.min(mE, e);
        if (overlapS < overlapE) {
          totalDown += (overlapE - overlapS);
        }
      }
      results.push({
        service,
        start: mS,
        end: mE,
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