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
    // Sort by start time
    intervals.sort((a, b) => a[0] - b[0]);

    const merged = [];
    if (intervals.length > 0) {
      let [currStart, currEnd] = intervals[0];

      for (let i = 1; i < intervals.length; i++) {
        const [nextStart, nextEnd] = intervals[i];
        // If gap between current end and next start is <= gap, merge
        if (nextStart - currEnd <= gap) {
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
      // Calculate unique minutes covered by original intervals within this merged span
      // Since merged spans are formed by joining overlapping/near-touching intervals,
      // we need to find the union of the original intervals that contribute to this span.
      // However, the prompt says "down counts only minutes actually covered, once each, 
      // excluding all quiet gaps". Since we merged based on gap, the "down" time 
      // is the sum of the lengths of the original intervals that were merged.
      
      // Re-evaluating: The merged span is [mStart, mEnd]. 
      // The "down" time is the sum of lengths of the original intervals that were 
      // joined into this specific merged block.
      
      // Let's refine the merging logic to track the original duration sum.
      // Because a merged block is a sequence of intervals where each gap <= gap.
    }
    
    // Correct approach for down time:
    // For each merged block, the 'down' time is the sum of lengths of 
    // the original intervals that were joined into it.
    // Wait, the prompt says "once each". If original intervals overlapped, 
    // we should only count the union.
    
    // Let's re-process the merged blocks correctly:
    // A merged block is formed by a sequence of original intervals where 
    // gap <= gap. The 'down' time is the length of the union of those 
    // original intervals.
  }

  // Let's rewrite the grouping logic clearly.
  const finalReport = [];
  for (const [service, intervals] of serviceMap.entries()) {
    intervals.sort((a, b) => a[0] - b[0]);
    
    let i = 0;
    while (i < intervals.length) {
      let [currStart, currEnd] = intervals[i];
      let group = [intervals[i]];
      let j = i + 1;
      while (j < intervals.length && intervals[j][0] - currEnd <= gap) {
        group.push(intervals[j]);
        currEnd = Math.max(currEnd, intervals[j][1]);
        j++;
      }
      
      // Calculate union of intervals in 'group'
      // Since they are sorted and we know they are connected by gap <= gap,
      // we still need to handle overlaps within the group.
      let unionStart = group[0][0];
      let unionEnd = group[0][1];
      let totalDown = 0;
      
      // Standard interval union for the group
      let sortedGroup = [...group].sort((a, b) => a[0] - b[0]);
      let currentUnionStart = sortedGroup[0][0];
      let currentUnionEnd = sortedGroup[0][1];
      
      for (let k = 1; k < sortedGroup.length; k++) {
        if (sortedGroup[k][0] < currentUnionEnd) {
          currentUnionEnd = Math.max(currentUnionEnd, sortedGroup[k][1]);
        } else {
          totalDown += (currentUnionEnd - currentUnionStart);
          currentUnionStart = sortedGroup[k][0];
          currentUnionEnd = sortedGroup[k][1];
        }
      }
      totalDown += (currentUnionEnd - currentUnionStart);

      // The span is the first start and last end of the group
      const minStart = sortedGroup[0][0];
      const maxEnd = sortedGroup[sortedGroup.length - 1][1];
      
      // Wait, the prompt says "first and last bounds of the clipped outages for the span"
      // This means the min of the first start in the group and max of the last end.
      // Since they are sorted, it's group[0][0] and group[last][1].
      
      finalReport.push({
        service,
        start: minStart,
        end: maxEnd,
        down: totalDown
      });
      
      i = j;
    }
  }

  finalReport.sort((a, b) => {
    if (a.start !== b.start) return a.start - b.start;
    if (a.service !== b.service) return a.service < b.service ? -1 : 1;
    return a.end - b.end;
  });

  return finalReport;
}