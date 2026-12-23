function solve({stock, orders}) {
  const results = [];
  const remaining = { ...stock };
  const orderStatus = [];

  const orderData = orders.map((o, index) => ({
    ...o,
    originalIndex: index,
    itemsMap: new Map()
  }));

  // Aggregate items per order
  orderData.forEach(order => {
    order.items.forEach(([sku, qty]) => {
      const current = order.itemsMap.get(sku) || 0;
      order.itemsMap.set(sku, current + qty);
    });
  });

  // Sort: Rush first, then by original order
  const sortedOrders = [...orderData].sort((a, b) => {
    if (a.rush !== b.rush) return a.rush ? -1 : 1;
    return a.originalIndex - b.originalIndex;
  });

  const processed = new Set();

  // Process in priority order
  for (const order of sortedOrders) {
    if (processed.has(order.id)) continue;

    let canShip = true;
    const missing = new Map();

    for (const [sku, qty] of order.itemsMap) {
      const available = remaining[sku] || 0;
      if (available < qty) {
        canShip = false;
        missing.set(sku, qty - available);
      }
    }

    if (canShip) {
      for (const [sku, qty] of order.itemsMap) {
        remaining[sku] -= qty;
      }
      // Mark as shipped
      const result = { id: order.id, status: "shipped", short: {} };
      // Find original index to place in correct position
      const originalIdx = order.originalIndex;
      orderStatus[originalIdx] = result;
      processed.add(order.id);
    } else {
      const result = { id: order.id, status: "waiting", short: Object.fromEntries(missing) };
      const originalIdx = order.originalIndex;
      orderStatus[originalIdx] = result;
    }
  }

  // Fill in missing slots for orders that weren't processed (though all are processed)
  // Ensure the results array matches the original order array length
  const finalResults = orderStatus.map(res => res || ({}).toString()); // Should not happen
  
  // Re-map to ensure correct order
  const finalOrderResults = orderData.map(o => {
    const res = orderStatus[o.originalIndex];
    return res;
  });

  return {
    results: finalOrderResults,
    remaining: remaining
  };
}