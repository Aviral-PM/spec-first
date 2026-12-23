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
    // Merge overlapping or touching periods for the same service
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
    if (merged.length > 0) {
      let currentIncident = [merged[0]];
      for (let i = 1; i < merged.length; i++) {
        const prevEnd = merged[i - 1][1];
        const currStart = merged[i][0];
        if (currStart - prevEnd <= gap) {
          currentIncident[currentIncident.length - 1] = [
            currentIncident[0][0],
            Math.max(currentIncident[currentIncident.length - 1][1], merged[i][1])
          ];
        } else {
          processIncident(service, currentIncident, results);
          currentIncident = [merged[i]];
        }
      }
      processIncident(service, currentIncident, results);
    }
  }

  function processIncident(service, periods, results) {
    const start = periods[0][0];
    const end = periods[periods.length - 1][1];
    let down = 0;
    for (const [s, e] of periods) {
      down += (e - s);
    }
    results.push({ service, start, end, down });
  }

  results.sort((a, b) => {
    if (a.start !== b.start) return a.start - b.start;
    if (a.service !== b.service) return a.service < b.service ? -1 : 1;
    return a.end - b.end;
  });

  return results;
}