function solve(input) {
  const { stock, orders } = input;
  
  // Create a mutable copy of stock for tracking remaining units
  let currentStock = {};
  for (const sku in stock) {
    currentStock[sku] = stock[sku];
  }

  // Separate orders into rush and non-rush groups while preserving original indices
  const rushOrders = [];
  const normalOrders = [];
  
  for (let i = 0; i < orders.length; i++) {
    const order = orders[i];
    if (order.rush) {
      rushOrders.push({ id: order.id, index: i, items: order.items });
    } else {
      normalOrders.push({ id: order.id, index: i, items: order.items });
    }
  }

  // Process rush orders first, maintaining their arrival order
  const results = new Array(orders.length);
  
  function processOrder(order) {
    let canShip = true;
    const missing = {};
    
    for (const item of order.items) {
      const [sku, qty] = item;
      if (!currentStock.hasOwnProperty(sku)) {
        currentStock[sku] = 0;
      }
      
      if (currentStock[sku] < qty) {
        canShip = false;
        missing[sku] = qty - currentStock[sku];
      } else {
        currentStock[sku] -= qty;
      }
    }
    
    if (canShip) {
      results[order.index] = { id: order.id, status: 'shipped', short: {} };
    } else {
      results[order.index] = { id: order.id, status: 'waiting', short: missing };
    }
  }

  // Process rush orders first
  for (const order of rushOrders) {
    processOrder(order);
  }

  // Then process normal orders in their original arrival order
  for (const order of normalOrders) {
    processOrder(order);
  }

  // Prepare remaining stock object with all original keys
  const remaining = {};
  for (const sku in stock) {
    remaining[sku] = currentStock[sku];
  }

  return { results, remaining };
}