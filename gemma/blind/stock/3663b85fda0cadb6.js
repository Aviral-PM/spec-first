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

  const indexedOrders = orderData.map((o, index) => ({ ...o, originalIndex: index }));

  const sortedOrders = [...indexedOrders].sort((a, b) => {
    if (a.rush !== b.rush) return a.rush ? -1 : 1;
    return a.originalIndex - b.originalIndex;
  });

  const statusMap = new Map();
  const finalResults = new Array(orders.length);

  for (const order of sortedOrders) {
    let canFulfill = true;
    let missing = {};

    for (const [sku, qty] of Object.entries(order.itemsMap)) {
      const available = remaining[sku] || 0;
      if (available < qty) {
        canFulfill = false;
        missing[sku] = qty - available;
      }
    }

    if (canFulfill) {
      for (const [sku, qty] of Object.entries(order.itemsMap)) {
        remaining[sku] -= qty;
      }
      statusMap.set(order.id, { status: "shipped", short: {} });
    } else {
      statusMap.set(order.id, { status: "waiting", short: missing });
    }
  }

  for (let i = 0; i < orders.length; i++) {
    const originalOrder = orders[i];
    finalResults[i] = {
      id: originalOrder.id,
      status: statusMap.get(originalOrder.id).status,
      short: statusMap.get(originalOrder.id).short
    };
  }

  return {
    results: finalResults,
    remaining: remaining
  };
}