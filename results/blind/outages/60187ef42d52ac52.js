function solve(input) {
    const { window: [winStart, winEnd], gap, alerts } = input;
    
    // Filter alerts that have a valid intersection with the window
    // Intersection is [max(start, winStart), min(end, winEnd))
    // Valid if start < end and max(start, winStart) < min(end, winEnd)
    const relevantAlerts = alerts.filter(([service, alertStart, alertEnd]) => {
        if (alertStart >= alertEnd) return false; // Zero or negative length
        
        const interStart = Math.max(alertStart, winStart);
        const interEnd = Math.min(alertEnd, winEnd);
        
        return interStart < interEnd;
    });

    // Sort alerts by start time, then by service ID for deterministic grouping
    relevantAlerts.sort((a, b) => {
        if (a[1] !== b[1]) return a[1] - b[1];
        return a[0].localeCompare(b[0]);
    });

    const incidents = [];
    let currentService = null;
    let incidentStart = 0;
    let incidentEnd = 0;
    let totalDown = 0;

    for (const [service, alertStart, alertEnd] of relevantAlerts) {
        if (currentService !== service) {
            // Finalize previous incident if it exists
            if (currentService !== null && incidentStart <= incidentEnd) {
                incidents.push({
                    service: currentService,
                    start: incidentStart,
                    end: incidentEnd,
                    down: totalDown
                });
            }
            
            // Start new incident
            currentService = service;
            incidentStart = alertStart;
            incidentEnd = alertEnd;
            totalDown = (alertEnd - alertStart);
        } else {
            // Same service, check if this alert connects to the current incident chain
            const quietTime = alertStart - incidentEnd;
            
            if (quietTime <= gap) {
                // Connects: extend the end and add downtime
                incidentEnd = Math.max(incidentEnd, alertEnd);
                totalDown += (alertEnd - alertStart);
            } else {
                // Does not connect: finalize current incident and start new one
                incidents.push({
                    service: currentService,
                    start: incidentStart,
                    end: incidentEnd,
                    down: totalDown
                });
                
                currentService = service;
                incidentStart = alertStart;
                incidentEnd = alertEnd;
                totalDown = (alertEnd - alertStart);
            }
        }
    }

    // Finalize the last incident
    if (currentService !== null && incidentStart <= incidentEnd) {
        incidents.push({
            service: currentService,
            start: incidentStart,
            end: incidentEnd,
            down: totalDown
        });
    }

    // Sort final result by start, then service, then end
    incidents.sort((a, b) => {
        if (a.start !== b.start) return a.start - b.start;
        if (a.service !== b.service) return a.service.localeCompare(b.service);
        return a.end - b.end;
    });

    return incidents;
}