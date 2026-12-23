function solve(input) {
  const { stock: initialStock, orders } = input;
  
  // Create a mutable copy of the stock map
  const currentStock = {};
  for (const sku in initialStock) {
    if (initialStock.hasOwnProperty(sku)) {
      currentStock[sku] = initialStock[sku];
    } else {
      currentStock[sku] = 0;
    }
  }

  // Ensure all original stock keys exist in currentStock even if value is 0 or missing initially
  for (const sku in initialStock) {
    if (!currentStock.hasOwnProperty(sku)) {
      currentStock[sku] = initialStock[sku];
    }
  }

  const results = [];
  
  // Separate orders into rush and non-rush while preserving original order within each tier
  const rushOrders = [];
  const normalOrders = [];
  
  for (let i = 0; i < orders.length; i++) {
    if (orders[i].rush) {
      rushOrders.push(orders[i]);
    } else {
      normalOrders.push(orders[i]);
    }
  }

  // Process rush orders first, preserving their original relative order
  function processOrder(order, isRush) {
    const missing = {};
    let canShip = true;

    // Count items for this order to handle multiple lines of same SKU efficiently
    const itemCounts = {};
    for (const item of order.items) {
      const sku = item[0];
      const qty = item[1];
      
      if (!itemCounts.hasOwnProperty(sku)) {
        itemCounts[sku] = 0;
      }
      itemCounts[sku] += qty;
    }

    // Check availability for each SKU needed by this order
    for (const sku in itemCounts) {
      const needed = itemCounts[sku];
      if (!currentStock.hasOwnProperty(sku)) {
        currentStock[sku] = 0;
      }
      
      if (currentStock[sku] < needed) {
        canShip = false;
        const deficit = needed - currentStock[sku];
        missing[sku] = deficit;
      }
    }

    if (canShip) {
      // Deduct stock
      for (const sku in itemCounts) {
        currentStock[sku] -= itemCounts[sku];
      }
      return { id: order.id, status: "shipped", short: {} };
    } else {
      return { id: order.id, status: "waiting", short: missing };
    }
  }

  // Process rush orders
  for (const order of rushOrders) {
    results.push(processOrder(order, true));
  }

  // Process normal orders
  for (const order of normalOrders) {
    results.push(processOrder(order, false));
  }

  // Ensure remaining has exactly the original stock keys
  const remaining = {};
  for (const sku in initialStock) {
    if (initialStock.hasOwnProperty(sku)) {
      remaining[sku] = currentStock[sku];
    } else {
      remaining[sku] = 0;
    }
  }

  return { results, remaining };
}