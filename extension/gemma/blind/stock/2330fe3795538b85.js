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

  const sortedIndices = [...Array(orders.length).keys()].sort((a, b) => {
    const orderA = orderData[a];
    const orderB = orderData[b];
    if (orderA.rush !== orderB.rush) {
      return orderA.rush ? -1 : 1;
    }
    return a - b;
  });

  const statusMap = new Map();
  const processed = new Set();

  for (const idx of sortedIndices) {
    const order = orderData[idx];
    if (order.items.length === 0) {
      statusMap.set(idx, { status: "shipped", short: {} });
      processed.add(idx);
      continue;
    }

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
      statusMap.set(idx, { status: "shipped", short: {} });
      processed.add(idx);
    } else {
      statusMap.set(idx, { status: "waiting", short: missing });
    }
  }

  // Second pass: Try to fill orders that were waiting because a previous 
  // waiting order blocked them, but could now be fulfilled.
  // However, the prompt implies a single pass logic where we try to fulfill 
  // as many as possible in the priority order.
  
  // Re-evaluating: The standard way to handle "keep trying later orders" 
  // is to iterate through the sorted list and if an order can't be fulfilled, 
  // we skip it and try the next one in the priority list.
  
  const finalStatus = new Array(orders.length);
  const finalRemaining = { ...stock };
  const fulfilled = new Set();

  // Correct logic: Iterate priority list. If can ship, ship and mark fulfilled.
  // If not, move to next in priority list.
  for (const idx of sortedIndices) {
    const order = orderData[idx];
    if (fulfilled.has(idx)) continue;
    if (order.items.length === 0) {
      finalStatus[idx] = { status: "shipped", short: {} };
      fulfilled.add(idx);
      continue;
    }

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
      finalStatus[idx] = { status: "shipped", short: {} };
      fulfilled.add(idx);
    } else {
      finalStatus[idx] = { status: "waiting", short: missing };
    }
  }

  // Final check: some orders might have become "shippable" because a 
  // previous order was skipped. We need to run the priority loop until 
  // no more progress can be made.
  let changed = true;
  while (changed) {
    changed = false;
    for (const idx of sortedIndices) {
      if (fulfilled.has(idx)) continue;
      const order = orderData[idx];
      if (order.items.length === 0) {
        finalStatus[idx] = { status: "shipped", short: {} };
        fulfilled.add(idx);
        changed = true;
        continue;
      }
      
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
        finalStatus[idx] = { status: "shipped", short: {} };
        fulfilled.add(idx);
        changed = true;
      } else {
        finalStatus[idx] = { status: "waiting", short: missing };
      }
    }
  }

  return {
    results: finalStatus.map((s, i) => ({ id: orders[i].id, ...s })),
    remaining: finalRemaining
  };
}