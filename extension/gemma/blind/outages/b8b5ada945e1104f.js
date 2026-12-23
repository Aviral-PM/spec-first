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

  const result = [];

  for (const [service, intervals] of serviceMap.entries()) {
    const sorted = intervals.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const merged = [];

    for (const [s, e] of sorted) {
      if (merged.length === 0) {
        merged.push([s, e]);
      } else {
        const [prevS, prevE] = merged[merged.length - 1];
        if (s <= prevE + gap) {
          merged[merged.length - 1] = [prevS, Math.max(prevE, e)];
        } else {
          merged.push([s, e]);
        }
      }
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