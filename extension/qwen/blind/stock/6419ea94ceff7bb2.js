function solve(input) {
  const { stock: initialStock, orders } = input;
  
  // Create a mutable copy of the stock map
  const currentStock = {};
  for (const sku in initialStock) {
    currentStock[sku] = initialStock[sku];
  }

  // Separate orders into rush and non-rush while preserving original order
  // We need to process rush first, then non-rush, but output results in original input order.
  // To do this, we can collect the results for each tier and then merge them back.
  
  const rushOrders = [];
  const normalOrders = [];
  
  orders.forEach(order => {
    if (order.rush) {
      rushOrders.push(order);
    } else {
      normalOrders.push(order);
    }
  });

  // Helper to calculate total quantity needed for an order
  function getOrderQuantity(order) {
    let totalQty = 0;
    for (const item of order.items) {
      totalQty += item[1];
    }
    return totalQty;
  }

  // Helper to check if an order can be fulfilled given current stock
  function canFulfill(order, currentStockMap) {
    for (const item of order.items) {
      const [sku, qty] = item;
      if (!currentStockMap[sku]) return false;
      if (currentStockMap[sku] < qty) return false;
    }
    return true;
  }

  // Helper to fulfill an order and update stock
  function fulfillOrder(order, currentStockMap) {
    const short = {};
    for (const item of order.items) {
      const [sku, qty] = item;
      if (!currentStockMap[sku]) {
        short[sku] = qty;
      } else {
        const available = currentStockMap[sku];
        if (available < qty) {
          short[sku] = qty - available;
        }
        // If we have enough, we just take it (no deficit recorded for this SKU in 'short')
        // But wait, the requirement says: "including every deficit". 
        // If we have enough, there is no deficit. So we only record if short.
        currentStockMap[sku] -= qty;
      }
    }
    return short;
  }

  // Process Rush Orders
  const rushResults = [];
  for (const order of rushOrders) {
    const result = { id: order.id, status: 'waiting', short: {} };
    if (canFulfill(order, currentStock)) {
      fulfillOrder(order, currentStock);
      result.status = 'shipped';
      result.short = {};
    } else {
      // Calculate specific deficits
      const short = {};
      for (const item of order.items) {
        const [sku, qty] = item;
        if (!currentStock[sku]) {
          short[sku] = qty;
        } else if (currentStock[sku] < qty) {
          short[sku] = qty - currentStock[sku];
        }
      }
      result.short = short;
    }
    rushResults.push(result);
  }

  // Process Normal Orders
  const normalResults = [];
  for (const order of normalOrders) {
    const result = { id: order.id, status: 'waiting', short: {} };
    if (canFulfill(order, currentStock)) {
      fulfillOrder(order, currentStock);
      result.status = 'shipped';
      result.short = {};
    } else {
      const short = {};
      for (const item of order.items) {
        const [sku, qty] = item;
        if (!currentStock[sku]) {
          short[sku] = qty;
        } else if (currentStock[sku] < qty) {
          short[sku] = qty - currentStock[sku];
        }
      }
      result.short = short;
    }
    normalResults.push(result);
  }

  // Merge results back into original input order
  const results = [];
  orders.forEach(order => {
    if (order.rush) {
      results.push(rushResults.find(r => r.id === order.id));
    } else {
      results.push(normalResults.find(r => r.id === order.id));
    }
  });

  // Prepare remaining stock ensuring all original keys are present
  const remaining = {};
  for (const sku in initialStock) {
    remaining[sku] = currentStock[sku];
  }

  return { results, remaining };
}