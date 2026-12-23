function solve(input) {
  const { stock, orders } = input;
  
  // Normalize stock: ensure all SKUs exist with non-negative integer values
  const currentStock = {};
  for (const sku in stock) {
    if (!Number.isInteger(stock[sku]) || stock[sku] < 0) {
      throw new Error("Invalid stock value");
    }
    currentStock[sku] = stock[sku];
  }

  // Separate orders into rush and non-rush, maintaining original relative order within tiers
  const rushOrders = [];
  const normalOrders = [];
  
  for (const order of orders) {
    if (order.rush) {
      rushOrders.push(order);
    } else {
      normalOrders.push(order);
    }
  }

  // Process all orders: rush first, then normal
  const allOrdersToProcess = [...rushOrders, ...normalOrders];
  
  const results = [];
  let remainingStock = JSON.parse(JSON.stringify(currentStock));

  for (const order of allOrdersToProcess) {
    const { id, items } = order;
    
    // Handle empty orders: they ship immediately with no shortage
    if (!items || items.length === 0) {
      results.push({
        id,
        status: "shipped",
        short: {}
      });
      continue;
    }

    // Aggregate demand per SKU for this order
    const demand = {};
    let totalQuantity = 0;
    
    for (const [sku, qty] of items) {
      if (!Number.isInteger(qty) || qty <= 0) {
        throw new Error("Invalid quantity in order");
      }
      if (!currentStock.hasOwnProperty(sku)) {
        // Treat absent stock as zero, but we still need to check availability
        // The problem says "Accept case-sensitive nonempty ASCII alphanumeric SKU names"
        // It implies valid SKUs are expected. If a SKU is not in input stock, 
        // it effectively has 0 available.
      }
      
      demand[sku] = (demand[sku] || 0) + qty;
      totalQuantity += qty;
    }

    // Check if we can fulfill the entire order
    let shortage = {};
    let canFulfill = true;

    for (const sku in demand) {
      const available = remainingStock[sku] || 0;
      const required = demand[sku];
      
      if (available < required) {
        canFulfill = false;
        shortage[sku] = required - available;
      }
    }

    if (canFulfill) {
      // Deduct stock
      for (const sku in demand) {
        remainingStock[sku] -= demand[sku];
      }
      
      results.push({
        id,
        status: "shipped",
        short: {}
      });
    } else {
      results.push({
        id,
        status: "waiting",
        short: shortage
      });
    }
  }

  return {
    results,
    remaining: remainingStock
  };
}