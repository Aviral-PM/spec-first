function solve({stock, orders}) {
  const results = [];
  const remaining = { ...stock };
  const orderData = orders.map(o => ({
    ...o,
    itemsMap: o.items.reduce((acc, [sku, qty]) => {
      acc[sku] = (acc[sku] || 0) + qty;
      return acc;
    }, {}),
    totalQty: o.items.reduce((sum, [_, qty]) => sum + qty, 0)
  }));

  const processed = new Set();
  const sortedIndices = [...Array(orders.length).keys()].sort((a, b) => {
    const a_o = orderData[a];
    const b_o = orderData[b];
    if (a_o.rush !== b_o.rush) return a_o.rush ? -1 : 1;
    return a - b;
  });

  let currentIdx = 0;
  while (currentIdx < sortedIndices.length) {
    const idx = sortedIndices[currentIdx];
    const order = orderData[idx];
    let canShip = true;
    let missing = {};

    for (const [sku, qty] of Object.entries(order.itemsMap)) {
      const available = remaining[sku] || 0;
      if (available < qty) {
        canShip = false;
        missing[sku] = qty - available;
      }
    }

    if (canShip) {
      for (const [sku, qty] of Object.entries(order.itemsMap)) {
        remaining[sku] -= qty;
      }
      results[idx] = { id: order.id, status: "shipped", short: {} };
      processed.add(idx);
      // Don't increment currentIdx, we want to see if we can fit more in this pass
    } else {
      results[idx] = { id: order.id, status: "waiting", short: missing };
      processed.add(idx);
      // Move to next in sorted order
      currentIdx++;
    }
  }

  // Re-run logic to ensure we catch orders that become available after others are removed
  // The prompt implies a greedy approach: try to fit as many as possible in the priority order.
  // Let's refine the logic: we need to iterate until no more orders can be fulfilled.
  
  const finalResults = new Array(orders.length);
  const finalRemaining = { ...stock };
  const fulfilled = new Set();

  let changed = true;
  while (changed) {
    changed = false;
    for (const idx of sortedIndices) {
      if (fulfilled.has(idx)) continue;
      
      const order = orderData[idx];
      let canShip = true;
      let missing = {};
      
      for (const [sku, qty] of Object.entries(order.itemsMap)) {
        const available = finalRemaining[sku] || 0;
        if (available < qty) {
          canShip = false;
          missing[sku] = qty - available;
        }
      }

      if (canShip) {
        for (const [sku, qty] of Object.entries(order.itemsMap)) {
          finalRemaining[sku] -= qty;
        }
        finalResults[idx] = { id: order.id, status: "shipped", short: {} };
        fulfilled.add(idx);
        changed = true;
      } else {
        finalResults[idx] = { id: order.id, status: "waiting", short: missing };
        // Once an order is "waiting" in a pass where it couldn't be fulfilled, 
        // it stays waiting unless a previous order was fulfilled.
        // However, the prompt says "keep trying later orders".
        // This means we should only mark it waiting if we've exhausted the priority list.
      }
    }
    // To properly handle "keep trying later orders", we only mark as waiting 
    // if it's impossible to fulfill in this current pass.
    // Let's simplify: The standard greedy approach for this is to iterate the sorted list.
  }

  // Corrected Greedy Logic:
  const final_results = new Array(orders.length);
  const final_rem = { ...stock };
  const processed_final = new Set();

  let progress = true;
  while (progress) {
    progress = false;
    for (const idx of sortedIndices) {
      if (processed_final.has(idx)) continue;
      const order = orderData[idx];
      let canShip = true;
      let missing = {};
      for (const [sku, qty] of Object.entries(order.itemsMap)) {
        const avail = final_rem[sku] || 0;
        if (avail < qty) {
          canShip = false;
          missing[sku] = qty - avail;
        }
      }
      if (canShip) {
        for (const [sku, qty] of Object.entries(order.itemsMap)) {
          final_rem[sku] -= qty;
        }
        final_results[idx] = { id: order.id, status: "shipped", short: {} };
        processed_final.add(idx);
        progress = true;
      }
    }
  }

  // Fill in the waiting statuses for those not processed
  for (let i = 0; i < orders.length; i++) {
    if (!processed_final.has(i)) {
      const order = orderData[i];
      const missing = {};
      for (const [sku, qty] of Object.entries(order.itemsMap)) {
        const avail = final_rem[sku] || 0;
        if (avail < qty) missing[sku] = qty - avail;
      }
      final_results[i] = { id: order.id, status: "waiting", short: missing };
    }
  }

  return { results: final_results, remaining: final_rem };
}