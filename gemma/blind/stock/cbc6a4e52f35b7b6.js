function solve({stock, orders}) {
  const results = [];
  const remaining = { ...stock };
  const orderData = orders.map(o => ({
    ...o,
    items: o.items.reduce((acc, [sku, qty]) => {
      acc[sku] = (acc[sku] || 0) + qty;
      return acc;
    }, {}),
    totalItems: o.items.reduce((sum, [_, qty]) => sum + qty, 0)
  }));

  const processed = new Set();
  const sortedIndices = [...Array(orders.length).keys()].sort((a, b) => {
    const orderA = orderData[a];
    const orderB = orderData[b];
    if (orderA.rush !== orderB.rush) return orderA.rush ? -1 : 1;
    return a - b;
  });

  const statusMap = new Map();

  for (const idx of sortedIndices) {
    const order = orderData[idx];
    if (order.items.length === 0) {
      statusMap.set(order.id, { status: "shipped", short: {} });
      continue;
    }

    let canShip = true;
    let missing = {};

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
      statusMap.set(order.id, { status: "shipped", short: {} });
    } else {
      statusMap.set(order.id, { status: "waiting", short: missing });
    }
  }

  for (let i = 0; i < orders.length; i++) {
    results.push({
      id: orders[i].id,
      status: statusMap.get(orders[i].id).status,
      short: statusMap.get(orders[i].id).short
    });
  }

  return { results, remaining };
}