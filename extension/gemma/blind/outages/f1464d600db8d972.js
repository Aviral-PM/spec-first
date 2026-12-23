function solve({ window, gap, alerts }) {
  const [winStart, winEnd] = window;
  const serviceMap = new Map();

  for (const [service, start, end] of alerts) {
    if (service === "" || start >= end) continue;

    const actualStart = Math.max(winStart, start);
    const actualEnd = Math.min(winEnd, end);

    if (actualStart < actualEnd) {
      if (!serviceMap.has(service)) serviceMap.set(service, []);
      serviceMap.get(service).push([actualStart, actualEnd]);
    }
  }

  const result = [];

  for (const [service, intervals] of serviceMap.entries()) {
    // Sort intervals by start time
    intervals.sort((a, b) => a[0] - b[0]);

    const merged = [];
    if (intervals.length > 0) {
      let [currStart, currEnd] = intervals[0];

      for (let i = 1; i < intervals.length; i++) {
        const [nextStart, nextEnd] = intervals[i];
        // If the gap between current end and next start is <= gap, merge
        if (nextStart <= currEnd + gap) {
          currEnd = Math.max(currEnd, nextEnd);
        } else {
          merged.push([currStart, currEnd]);
          [currStart, currEnd] = [nextStart, nextEnd];
        }
      }
      merged.push([currStart, currEnd]);

      // Calculate down time for each merged incident
      // Since merged intervals are non-overlapping and joined by gaps > gap,
      // we need to sum the lengths of the original intervals that comprise this group.
      // However, the prompt says "group outages into one incident... Use the first and last bounds".
      // And "down counts only minutes actually covered... excluding all quiet gaps".
      
      // Re-processing to group:
      let groupStart = -1;
      let groupEnd = -1;
      let groupDown = 0;
      let currentGroup = [];

      for (let i = 0; i < merged.length; i++) {
        // The "merged" array already represents the grouped incidents.
        // But we need to calculate the 'down' time for each merged block.
        // A merged block is formed by original intervals where gap <= gap.
        // Wait, the logic above already groups them. Let's re-evaluate.
      }
      
      // Correct logic for grouping:
      // The 'merged' array above actually represents the final grouped incidents 
      // because we merged any that were within 'gap' of each other.
      
      for (const [mStart, mEnd] of merged) {
        // To find 'down' time, we need to sum the lengths of original 
        // intervals that contributed to this specific merged block.
        // Since the 'merged' blocks are disjoint and separated by > gap,
        // we find which original intervals fall into which merged block.
        
        let totalDown = 0;
        for (const [oStart, oEnd] of intervals) {
          if (oStart >= mStart && oEnd <= mEnd) {
            totalDown += (oEnd - oStart);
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
  }

  // Sort: start (asc), service (asc), end (asc)
  result.sort((a, b) => {
    if (a.start !== b.start) return a.start - b.start;
    if (a.service !== b.service) return a.service < b.service ? -1 : 1;
    return a.end - b.end;
  });

  return result;
}