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

    // Group by gap
    if (merged.length > 0) {
      let currentGroup = [merged[0]];
      for (let i = 1; i < merged.length; i++) {
        const prevEnd = currentGroup[currentGroup.length - 1][1];
        const [nextS, nextE] = merged[i];
        
        if (nextS - prevEnd <= gap) {
          currentGroup[currentGroup.length - 1][1] = Math.max(currentGroup[currentGroup.length - 1][1], nextE);
        } else {
          currentGroup.push(merged[i]);
        }
      }

      // Calculate final spans and down time
      for (const group of currentGroup) {
        let totalDown = 0;
        for (const [s, e] of group) {
          totalDown += (e - s);
        }
        
        // The "down" time is the sum of the individual merged segments 
        // within the group, as quiet time is excluded.
        // However, the prompt says "Down counts each covered minute once and excludes all quiet time".
        // Since we merged overlapping/touching segments into 'merged', 
        // and then grouped by 'gap', the 'down' is the sum of lengths of segments 
        // in the group that were NOT part of the gap.
        
        // Wait, the logic above for 'merged' already handles overlapping. 
        // The group is a sequence of merged segments where gap <= gap.
        // The actual down time is the sum of (e-s) for each segment in the group.
        
        let actualDown = 0;
        for (const [s, e] of group) {
          actualDown += (e - s);
        }

        // Re-calculating actualDown correctly:
        // A group is a list of [s, e] pairs. 
        // The gap is the space between these pairs.
        // The total down is the sum of (e-s) for all pairs in the group.
        
        // Let's re-verify: "Down counts each covered minute once and excludes all quiet time within the span."
        // A group's span is [group[0].start, group[last].end].
        // The down time is the sum of (e-s) for all [s, e] in that group.
        
        // Correction: The 'merged' array already ensures no overlaps. 
        // The 'group' is a collection of these non-overlapping segments.
        
        let sumDown = 0;
        for (const [s, e] of group) {
          sumDown += (e - s);
        }
        
        // The group is formed by segments where gap <= gap.
        // The "down" is the sum of the durations of the segments.
        // Because 'merged' segments are disjoint, sumDown is correct.
        
        // Wait, if a group is [10, 20] and [30, 40] with gap 10, 
        // the span is [10, 40]. The down time is (20-10) + (40-30) = 20.
        // The gap is (30-20) = 10.
        
        // Let's re-calculate sumDown for the group.
        let groupDown = 0;
        for (const [s, e] of group) {
          groupDown += (e - s);
        }

        results.push({
          service,
          start: group[0][0],
          end: group[group.length - 1][1],
          down: groupDown
        });
      }
    }
  }

  results.sort((a, b) => {
    if (a.start !== b.start) return a.start - b.start;
    if (a.service !== b.service) return a.service < b.service ? -1 : 1;
    return a.end - b.end;
  });

  return results;
}