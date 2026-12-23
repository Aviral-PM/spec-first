function solve({stock, orders}) {
  const results = [];
  const remaining = { ...stock };
  const orderData = orders.map(o => ({
    ...o,
    itemsMap: o.items.reduce((acc, [sku, qty]) => {
      acc[sku] = (acc[sku] || 0) + qty;
      return acc;
    }, {}),
    totalItems: o.items.reduce((sum, [_, qty]) => sum + qty, 0)
  }));

  const sortedIndices = [...Array(orders.length).keys()].sort((a, b) => {
    const a_obj = orderData[a];
    const b_obj = orderData[b];
    if (a_obj.rush !== b_obj.rush) {
      return a_obj.rush ? -1 : 1;
    }
    return a - b;
  });

  const statusMap = new Map();

  for (const idx of sortedIndices) {
    const order = orderData[idx];
    if (order.totalItems === 0) {
      statusMap.set(order.id, { status: "shipped", short: {} });
      continue;
    }

    let canFill = true;
    const missing = {};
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
      statusMap.set(order.id, { status: "shipped", short: {} });
    } else {
      statusMap.set(order.id, { status: "waiting", short: missing });
    }
  }

  const finalResults = orders.map(o => statusMap.get(o.id));

  return {
    results: finalResults,
    remaining: remaining
  };
}