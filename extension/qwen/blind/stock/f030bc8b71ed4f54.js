function solve(input) {
  const { stock: initialStock, orders } = input;
  
  // Create a mutable copy of the stock map
  const currentStock = {};
  for (const sku in initialStock) {
    currentStock[sku] = initialStock[sku];
  }

  // Separate orders into rush and non-rush while preserving original order
  // We need to track indices to maintain original order in results
  let rushOrders = [];
  let normalOrders = [];
  
  for (let i = 0; i < orders.length; i++) {
    const order = orders[i];
    if (order.rush) {
      rushOrders.push({ id: order.id, originalIndex: i });
    } else {
      normalOrders.push({ id: order.id, originalIndex: i });
    }
  }

  // Sort rush orders by arrival order (which is already preserved in our list)
  // Sort normal orders by arrival order
  rushOrders.sort((a, b) => a.originalIndex - b.originalIndex);
  normalOrders.sort((a, b) => a.originalIndex - b.originalIndex);

  const allOrdersToProcess = [...rushOrders, ...normalOrders];

  const results = new Array(orders.length);
  
  // Process each order in the prioritized sequence
  for (const { id } of allOrdersToProcess) {
    const orderIdx = orders.findIndex(o => o.id === id);
    if (orderIdx === -1) continue; // Should not happen based on preconditions
    
    const order = orders[orderIdx];
    let canShip = true;
    const missing = {};

    // Calculate total needed for this order
    for (const item of order.items) {
      const [sku, qty] = item;
      if (!currentStock.hasOwnProperty(sku)) {
        currentStock[sku] = 0;
      }
      
      if (currentStock[sku] < qty) {
        canShip = false;
        missing[sku] = (missing[sku] || 0) + (qty - currentStock[sku]);
      }
    }

    if (canShip) {
      // Deduct stock
      for (const item of order.items) {
        const [sku, qty] = item;
        currentStock[sku] -= qty;
      }
      results[orderIdx] = { id, status: "shipped", short: {} };
    } else {
      // Ensure missing keys exist in the result even if quantity is 0 for some reason
      // Actually, the problem says "including every deficit", so we only include SKUs with deficits
      results[orderIdx] = { id, status: "waiting", short: missing };
    }
  }

  // Ensure remaining has exactly the original stock keys
  const remaining = {};
  for (const sku in initialStock) {
    remaining[sku] = currentStock[sku];
  }

  return { results, remaining };
}