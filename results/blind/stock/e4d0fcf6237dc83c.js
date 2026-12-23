function solve(input) {
  const { stock: initialStock, orders } = input;
  
  // Create a mutable copy of the stock map
  let currentStock = {};
  for (const sku in initialStock) {
    currentStock[sku] = initialStock[sku];
  }

  // Separate orders into rush and non-rush while preserving original order
  const rushOrders = [];
  const normalOrders = [];
  
  for (let i = 0; i < orders.length; i++) {
    if (orders[i].rush) {
      rushOrders.push(orders[i]);
    } else {
      normalOrders.push(orders[i]);
    }
  }

  // Process rush orders first, then normal orders
  const allProcessingOrders = [...rushOrders, ...normalOrders];

  const results = [];

  for (const order of allProcessingOrders) {
    let canShip = true;
    const missing = {};
    
    // Check if we can fulfill the order
    for (const item of order.items) {
      const [sku, quantity] = item;
      const available = currentStock[sku] || 0;
      
      if (quantity > available) {
        canShip = false;
        missing[sku] = (missing[sku] || 0) + (quantity - available);
      } else {
        currentStock[sku] -= quantity;
      }
    }

    const resultEntry = {
      id: order.id,
      status: canShip ? 'shipped' : 'waiting',
      short: canShip ? {} : missing
    };
    
    results.push(resultEntry);
  }

  // Ensure remaining has all original stock keys with zero if exhausted
  const remaining = {};
  for (const sku in initialStock) {
    remaining[sku] = currentStock[sku];
  }

  return { results, remaining };
}