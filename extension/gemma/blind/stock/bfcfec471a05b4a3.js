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
  const queue = [...orderData.map((_, i) => i)];

  while (queue.length > 0) {
    const orderIdx = queue.shift();
    const order = orderData[orderIdx];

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
      results[orderIdx] = { id: order.id, status: "shipped", short: {} };
    } else {
      results[orderIdx] = { id: order.id, status: "waiting", short: missing };
      // Re-queue this order to try again after others
      queue.push(orderIdx);
      // Move to end of queue to allow others to try
      const currentIdx = queue.indexOf(orderIdx);
      queue.splice(currentIdx, 1);
      queue.push(orderIdx);
    }
  }

  // The logic above needs to prioritize Rush. Let's refine the selection logic.
  // Re-implementing with proper priority:
  
  const finalResults = new Array(orders.length);
  const finalRemaining = { ...stock };
  const pending = orders.map((o, i) => ({ ...o, index: i, itemsMap: o.items.reduce((acc, [sku, qty]) => {
    acc[sku] = (acc[sku] || 0) + qty;
    return acc;
  }, {}) }));

  let changed = true;
  while (changed) {
    changed = false;
    // Sort: Rush first, then original order
    pending.sort((a, b) => (b.rush ? 1 : 0) - (a.rush ? 1 : 0) || a.index - b.index);
    
    for (let i = 0; i < pending.length; i++) {
      const order = pending[i];
      let canShip = true;
      let missing = {};
      
      for (const [sku, qty] of Object.entries(order.itemsMap)) {
        const avail = finalRemaining[sku] || 0;
        if (avail < qty) {
          canShip = false;
          missing[sku] = qty - avail;
        }
      }

      if (canShip) {
        for (const [sku, qty] of Object.entries(order.itemsMap)) {
          finalRemaining[sku] -= qty;
        }
        finalResults[order.index] = { id: order.id, status: "shipped", short: {} };
        pending.splice(i, 1);
        i--;
        changed = true;
      } else {
        if (!finalResults[order.index]) {
          finalResults[order.index] = { id: order.id, status: "waiting", short: missing };
        }
        // If it can't ship now, it might later if others ship. 
        // But we only want to mark it "waiting" once it fails a turn where it could have been.
        // Actually, the prompt implies we try to ship as much as possible.
        // If it fails, we keep it in pending.
      }
    }
    
    // To prevent infinite loops if an order is impossible:
    // If an order fails even when all other possible orders are shipped, it stays waiting.
    // We need to ensure we don't loop forever.
    // A simple way: if an order fails and no other orders can be fulfilled, break.
    let anyPossible = false;
    for (let i = 0; i < pending.length; i++) {
      const order = pending[i];
      let possible = true;
      for (const [sku, qty] of Object.entries(order.itemsMap)) {
        if ((finalRemaining[sku] || 0) < qty) possible = false;
      }
      if (possible) { anyPossible = true; break; }
    }
    if (!anyPossible) break;
  }

  // Fill in missing results for orders that never got shipped
  for (let i = 0; i < orders.length; i++) {
    if (!finalResults[i]) {
      const order = orders[i];
      const itemsMap = order.items.reduce((acc, [sku, qty]) => {
        acc[sku] = (acc[sku] || 0) + qty;
        return acc;
      }, {});
      let missing = {};
      for (const [sku, qty] of Object.entries(itemsMap)) {
        missing[sku] = qty - (finalRemaining[sku] || 0);
      }
      finalResults[i] = { id: order.id, status: "waiting", short: missing };
    }
  }

  return { results: finalResults, remaining: finalRemaining };
}