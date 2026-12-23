function solve({window, gap, alerts}) {
  const [winStart, winEnd] = window;
  const serviceMap = new Map();

  for (const [service, start, end] of alerts) {
    if (service === "" || start >= end) continue;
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
    
    if (sorted.length > 0) {
      let [currStart, currEnd] = sorted[0];
      for (let i = 1; i < sorted.length; i++) {
        const [nextStart, nextEnd] = sorted[i];
        if (nextStart <= currEnd + gap) {
          currEnd = Math.max(currEnd, nextEnd);
        } else {
          merged.push([currStart, currEnd]);
          [currStart, currEnd] = [nextStart, nextEnd];
        }
      }
      merged.push([currStart, currEnd]);
    }

    for (const [mStart, mEnd] of merged) {
      let totalDown = 0;
      for (const [s, e] of sorted) {
        const overlapStart = Math.max(mStart, s);
        const overlapEnd = Math.min(mEnd, e);
        if (overlapStart < overlapEnd) {
          totalDown += (overlapEnd - overlapStart);
        }
      }
      result.push({
        service,
        start: mStart,
        end: mEnd,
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