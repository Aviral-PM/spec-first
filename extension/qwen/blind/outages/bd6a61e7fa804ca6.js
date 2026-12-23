function solve(input) {
  const { window: [winStart, winEnd], gap, alerts } = input;
  
  if (winStart >= winEnd || gap < 0) return [];
  
  let incidents = [];
  
  for (const alert of alerts) {
    if (!Array.isArray(alert) || alert.length !== 3) continue;
    const [service, alertStart, alertEnd] = alert;
    
    if (typeof service !== 'string' || !service) continue;
    if (alertStart >= alertEnd) continue;
    
    let clipStart = Math.max(winStart, alertStart);
    let clipEnd = Math.min(winEnd, alertEnd);
    
    if (clipStart >= clipEnd) continue;
    
    incidents.push({ service, start: clipStart, end: clipEnd });
  }
  
  incidents.sort((a, b) => {
    if (a.start !== b.start) return a.start - b.start;
    if (a.service !== b.service) return a.service < b.service ? -1 : 1;
    return a.end - b.end;
  });
  
  let result = [];
  let currentIncident = null;
  
  for (const inc of incidents) {
    if (!currentIncident) {
      currentIncident = { service: inc.service, start: inc.start, end: inc.end, down: 0 };
    } else if (inc.service === currentIncident.service && inc.start <= currentIncident.end + gap) {
      if (inc.start > currentIncident.end) {
        currentIncident.down += inc.start - currentIncident.end;
      }
      currentIncident.end = Math.max(currentIncident.end, inc.end);
    } else {
      result.push({ service: currentIncident.service, start: currentIncident.start, end: currentIncident.end, down: currentIncident.down });
      currentIncident = { service: inc.service, start: inc.start, end: inc.end, down: 0 };
    }
  }
  
  if (currentIncident) {
    result.push({ service: currentIncident.service, start: currentIncident.start, end: currentIncident.end, down: currentIncident.down });
  }
  
  return result;
}