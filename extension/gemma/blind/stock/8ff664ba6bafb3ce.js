function solve({stock, orders}) {
  const remaining = { ...stock };
  const results = [];
  const orderMap = new Map();

  // Pre-process orders to group items by SKU
  orders.forEach(order => {
    const totals = {};
    order.items.forEach(([sku, qty]) => {
      totals[sku] = (totals[sku] || 0) + qty;
    });
    orderMap.set(order.id, {
      rush: order.rush,
      items: totals,
      originalIndex: results.length
    });
  });

  // Sort orders: Rush first, then by original appearance
  const sortedOrderIds = Array.from(orderMap.keys()).sort((a, b) => {
    const orderA = orderMap.get(a);
    const orderB = orderMap.get(b);
    if (orderA.rush !== orderB.rush) {
      return orderA.rush ? -1 : 1;
    }
    return orderA.originalIndex - orderB.originalIndex;
  });

  const statusMap = new Map();

  // Process sorted orders
  for (const id of sortedOrderIds) {
    const order = orderMap.get(id);
    let canShip = true;
    const missing = {};

    for (const [sku, qty] of Object.entries(order.items)) {
      const available = remaining[sku] || 0;
      if (available < qty) {
        canShip = false;
        missing[sku] = qty - available;
      }
    }

    if (canShip) {
      for (const [sku, qty] of Object.entries(order.items)) {
        remaining[sku] -= qty;
      }
      statusMap.set(id, { status: "shipped", short: {} });
    } else {
      statusMap.set(id, { status: "waiting", short: missing });
    }
  }

  // Map back to original order list
  const finalResults = orders.map(order => ({
    id: order.id,
    status: statusMap.get(order.id).status,
    short: statusMap.get(order.id).short
  }));

  return {
    results: finalResults,
    remaining: remaining
  };
}