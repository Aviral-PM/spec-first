function solve(input) {
  const { stock: initialStock, orders } = input;
  
  // Create a mutable copy of the stock map
  let currentStock = {};
  for (const sku in initialStock) {
    if (initialStock.hasOwnProperty(sku)) {
      currentStock[sku] = initialStock[sku];
    }
  }

  // Ensure all SKUs from orders exist in currentStock, defaulting to 0
  const orderSKUs = new Set();
  for (const order of orders) {
    for (const item of order.items) {
      orderSKUs.add(item[0]);
    }
  }
  
  // Rebuild stock map ensuring all keys exist (including those with 0)
  const allStockKeys = new Set(Object.keys(currentStock));
  for (const sku of orderSKUs) {
    if (!allStockKeys.has(sku)) {
      currentStock[sku] = 0;
      allStockKeys.add(sku);
    }
  }

  // Separate orders into rush and non-rush tiers while preserving original relative order within each tier
  const rushOrders = [];
  const normalOrders = [];
  
  for (let i = 0; i < orders.length; i++) {
    const order = orders[i];
    if (order.rush) {
      rushOrders.push(order);
    } else {
      normalOrders.push(order);
    }
  }

  // Process Rush Orders first
  let results = [];
  
  function processOrder(order, tierName) {
    const orderItems = order.items;
    if (orderItems.length === 0) {
      // Empty order ships immediately
      results.push({
        id: order.id,
        status: "shipped",
        short: {}
      });
      return true;
    }

    // Calculate total required per SKU for this specific order
    const needed = {};
    let canFulfill = true;
    
    for (const item of orderItems) {
      const sku = item[0];
      const qty = item[1];
      
      if (!currentStock.hasOwnProperty(sku)) {
        currentStock[sku] = 0;
      }
      
      needed[sku] = (needed[sku] || 0) + qty;
    }

    // Check availability for all SKUs in this order
    const missing = {};
    for (const sku in needed) {
      if (currentStock.hasOwnProperty(sku)) {
        if (currentStock[sku] < needed[sku]) {
          canFulfill = false;
          const deficit = needed[sku] - currentStock[sku];
          missing[sku] = deficit;
        }
      } else {
        canFulfill = false;
        missing[sku] = needed[sku];
      }
    }

    if (canFulfill) {
      // Deduct stock
      for (const sku in needed) {
        currentStock[sku] -= needed[sku];
      }
      
      results.push({
        id: order.id,
        status: "shipped",
        short: {}
      });
    } else {
      // Cannot fulfill, record waiting with missing quantities
      results.push({
        id: order.id,
        status: "waiting",
        short: missing
      });
    }
    
    return true;
  }

  // Process Rush Tier (preserving arrival order)
  for (const order of rushOrders) {
    processOrder(order);
  }

  // Process Normal Tier (preserving arrival order)
  for (const order of normalOrders) {
    processOrder(order);
  }

  // Build remaining stock object ensuring all original keys are present
  const remaining = {};
  for (const sku in initialStock) {
    if (initialStock.hasOwnProperty(sku)) {
      remaining[sku] = currentStock[sku];
    }
  }

  return {
    results,
    remaining
  };
}