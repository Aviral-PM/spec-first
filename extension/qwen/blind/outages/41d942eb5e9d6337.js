function solve(input) {
    const { window: [winStart, winEnd], gap, alerts } = input;
    
    if (winStart >= winEnd || gap < 0) {
        return [];
    }

    // Filter and clip alerts to the window
    let clippedAlerts = [];
    for (const alert of alerts) {
        const [service, aStart, aEnd] = alert;
        
        // Ignore reversed or zero-length alerts
        if (aStart >= aEnd || service.length === 0) continue;

        // Clip start to window start (inclusive)
        let s = Math.max(aStart, winStart);
        // Clip end to window end (exclusive)
        let e = Math.min(aEnd, winEnd);

        // Ignore if no intersection remains
        if (s >= e) continue;

        clippedAlerts.push({ service, start: s, end: e });
    }

    // Sort by start time, then service ID, then end time
    clippedAlerts.sort((a, b) => {
        if (a.start !== b.start) return a.start - b.start;
        if (a.service !== b.service) return a.service < b.service ? -1 : 1;
        return a.end - b.end;
    });

    const incidents = [];
    let currentIncident = null;

    for (const alert of clippedAlerts) {
        if (!currentIncident) {
            // Start new incident
            currentIncident = {
                service: alert.service,
                start: alert.start,
                end: alert.end,
                down: 0
            };
        } else if (alert.service === currentIncident.service) {
            // Same service
            const gapTime = alert.start - currentIncident.end;
            
            if (gapTime <= gap) {
                // Merge into current incident
                currentIncident.end = Math.max(currentIncident.end, alert.end);
                currentIncident.down += (alert.end - alert.start);
            } else {
                // Gap is too large, finalize current and start new
                incidents.push(currentIncident);
                currentIncident = {
                    service: alert.service,
                    start: alert.start,
                    end: alert.end,
                    down: 0
                };
            }
        } else {
            // Different service, finalize current and start new
            incidents.push(currentIncident);
            currentIncident = {
                service: alert.service,
                start: alert.start,
                end: alert.end,
                down: 0
            };
        }
    }

    if (currentIncident) {
        incidents.push(currentIncident);
    }

    // Final sort by start, then service ID, then end
    incidents.sort((a, b) => {
        if (a.start !== b.start) return a.start - b.start;
        if (a.service !== b.service) return a.service < b.service ? -1 : 1;
        return a.end - b.end;
    });

    return incidents;
}