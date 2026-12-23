function solve({stock, orders}) {
  const results = [];
  const remaining = { ...stock };
  const orderData = orders.map(o => ({
    ...o,
    itemsMap: new Map(),
    totalNeeded: 0
  }));

  // Aggregate items per order
  orderData.forEach(order => {
    order.items.forEach(([sku, qty]) => {
      const current = order.itemsMap.get(sku) || 0;
      order.itemsMap.set(sku, current + qty);
      order.totalNeeded += qty;
    });
  });

  // Sort by priority: Rush first, then original index
  const sortedIndices = orderData
    .map((_, index) => index)
    .sort((a, b) => {
      if (orderData[a].rush !== orderData[b].rush) {
        return orderData[a].rush ? -1 : 1;
      }
      return a - b;
    });

  const statusMap = new Map();
  const processed = new Set();

  // Process orders in priority order
  for (const idx of sortedIndices) {
    const order = orderData[idx];
    let canFill = true;
    let missing = new Map();

    for (let [sku, qty] of order.itemsMap) {
      const available = remaining[sku] || 0;
      if (available < qty) {
        canFill = false;
        missing.set(sku, qty - available);
      }
    }

    if (canFill) {
      for (let [sku, qty] of order.itemsMap) {
        remaining[sku] -= qty;
      }
      statusMap.set(idx, {
        id: order.id,
        status: "shipped",
        short: {}
      });
    } else {
      statusMap.set(idx, {
        id: order.id,
        status: "waiting",
        short: Object.fromEntries(missing)
      });
    }
  }

  // Map results back to original order positions
  for (let i = 0; i < orders.length; i++) {
    results.push(statusMap.get(i));
  }

  return {
    results,
    remaining
  };
}