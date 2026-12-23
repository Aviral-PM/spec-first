function solve({ stock, orders }) {
  const remaining = { ...stock };
  const results = [];
  const orderData = orders.map(o => ({
    ...o,
    items: o.items.reduce((acc, [sku, qty]) => {
      acc[sku] = (acc[sku] || 0) + qty;
      return acc;
    }, {}),
    totalNeeded: o.items.reduce((sum, [_, qty]) => sum + qty, 0)
  }));

  const processed = new Set();
  const sortedIndices = [...Array(orders.length).keys()].sort((a, b) => {
    const orderA = orderData[a];
    const orderB = orderData[b];
    if (orderA.rush !== orderB.rush) {
      return orderA.rush ? -1 : 1;
    }
    return a - b;
  });

  const statusMap = new Map();

  for (const idx of sortedIndices) {
    const order = orderData[idx];
    if (processed.has(idx)) continue;

    let canFill = true;
    const missing = {};

    for (const [sku, qty] of Object.entries(order.items)) {
      const available = remaining[sku] || 0;
      if (available < qty) {
        canFill = false;
        missing[sku] = qty - available;
      }
    }

    if (canFill) {
      for (const [sku, qty] of Object.entries(order.items)) {
        remaining[sku] -= qty;
      }
      statusMap.set(idx, { status: "shipped", short: {} });
      processed.add(idx);
    } else {
      statusMap.set(idx, { status: "waiting", short: missing });
    }
  }

  const finalResults = orders.map((_, i) => statusMap.get(i));
  
  // Ensure remaining contains all original keys
  for (const sku in stock) {
    if (remaining[sku] === undefined) remaining[sku] = 0;
  }

  return {
    results: finalResults,
    remaining: remaining
  };
}