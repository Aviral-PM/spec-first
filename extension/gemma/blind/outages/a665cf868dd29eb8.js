function solve({window, gap, alerts}) {
  const [winStart, winEnd] = window;
  const serviceMap = new Map();

  for (const [service, start, end] of alerts) {
    if (start >= end || service === "") continue;
    const s = Math.max(winStart, start);
    const e = Math.min(winEnd, end);
    if (s >= e) continue;

    if (!serviceMap.has(service)) serviceMap.set(service, []);
    serviceMap.get(service).push([s, e]);
  }

  const result = [];

  for (const [service, intervals] of serviceMap.entries()) {
    // Sort intervals by start time
    intervals.sort((a, b) => a[0] - b[0] || a[1] - b[1]);

    const merged = [];
    if (intervals.length === 0) continue;

    let [currStart, currEnd] = intervals[0];

    for (let i = 1; i < intervals.length; i++) {
      const [nextStart, nextEnd] = intervals[i];
      if (nextStart <= currEnd + gap) {
        currEnd = Math.max(currEnd, nextEnd);
      } else {
        merged.push({
          service,
          start: currStart,
          end: currEnd,
          down: currEnd - currStart
        });
        [currStart, currEnd] = [nextStart, nextEnd];
      }
    }
    merged.push({
      service,
      start: currStart,
      end: currEnd,
      down: currEnd - currStart
    });

    for (const item of merged) {
      result.push(item);
    }
  }

  result.sort((a, b) => {
    if (a.start !== b.start) return a.start - b.start;
    if (a.service !== b.service) return a.service < b.service ? -1 : 1;
    return a.end - b.end;
  });

  return result;
}