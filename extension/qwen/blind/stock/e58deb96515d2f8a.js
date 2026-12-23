function solve(input) {
  const { stock: initialStock, orders } = input;
  
  // Create a mutable copy of the stock map
  const currentStock = {};
  for (const sku in initialStock) {
    if (Object.prototype.hasOwnProperty.call(initialStock, sku)) {
      currentStock[sku] = initialStock[sku];
    } else {
      currentStock[sku] = 0;
    }
  }

  // Separate orders into rush and non-rush, preserving original order within tiers
  const rushOrders = [];
  const normalOrders = [];
  
  for (const order of orders) {
    if (order.rush) {
      rushOrders.push(order);
    } else {
      normalOrders.push(order);
    }
  }

  // Process rush orders first, then normal orders
  const allOrdersToProcess = [...rushOrders, ...normalOrders];
  
  const results = [];
  
  for (const order of allOrdersToProcess) {
    let canShip = true;
    const shortageMap = {};
    
    // Check if we can fulfill the order
    for (const [sku, quantity] of order.items) {
      const available = currentStock[sku] || 0;
      if (available < quantity) {
        canShip = false;
        shortageMap[sku] = quantity - available;
      }
    }
    
    // Determine result status and short string
    let status;
    let short;
    
    if (canShip) {
      status = "shipped";
      short = {};
      
      // Deduct stock
      for (const [sku, quantity] of order.items) {
        currentStock[sku] -= quantity;
      }
    } else {
      status = "waiting";
      // short is the map of deficient SKUs to units missing
      short = shortageMap;
    }
    
    results.push({
      id: order.id,
      status,
      short
    });
  }
  
  // Build remaining stock object including keys with zero quantity
  const remaining = {};
  for (const sku in currentStock) {
    if (Object.prototype.hasOwnProperty.call(currentStock, sku)) {
      remaining[sku] = currentStock[sku];
    }
  }
  
  return { results, remaining };
}