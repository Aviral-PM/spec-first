function solve({stock, orders}) {
  const results = [];
  const remaining = { ...stock };
  const orderData = orders.map(o => ({
    ...o,
    itemsMap: o.items.reduce((acc, [sku, qty]) => {
      acc[sku] = (acc[sku] || 0) + qty;
      return acc;
    }, {}),
    totalNeeded: o.items.reduce((sum, [_, qty]) => sum + qty, 0)
  }));

  const processed = new Set();
  const orderIndices = orders.map((_, i) => i);

  // Sort indices: Rush first, then by original position
  const sortedIndices = [...orderIndices].sort((a, b) => {
    if (orderData[a].rush !== orderData[b].rush) {
      return orderData[a].rush ? -1 : 1;
    }
    return a - b;
  });

  const statusMap = new Map();

  for (const idx of sortedIndices) {
    const order = orderData[idx];
    let canFill = true;
    let missing = {};

    for (const [sku, qty] of Object.entries(order.itemsMap)) {
      const available = remaining[sku] || 0;
      if (available < qty) {
        canFill = false;
        missing[sku] = qty - available;
      }
    }

    if (canFill) {
      for (const [sku, qty] of Object.entries(order.itemsMap)) {
        remaining[sku] -= qty;
      }
      statusMap.set(idx, {
        status: "shipped",
        short: {}
      });
    } else {
      statusMap.set(idx, {
        status: "waiting",
        short: missing
      });
    }
  }

  // Reassemble in original order
  for (let i = 0; i < orders.length; i++) {
    results.push({
      id: orders[i].id,
      status: statusMap.get(i).status,
      short: statusMap.get(i).short
    });
  }

  return {
    results,
    remaining
  };
}