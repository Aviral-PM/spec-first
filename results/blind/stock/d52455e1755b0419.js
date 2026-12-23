function solve(input) {
  const { stock, orders } = input;
  
  // Create a working copy of the stock map
  const currentStock = {};
  for (const sku in stock) {
    if (stock.hasOwnProperty(sku)) {
      currentStock[sku] = stock[sku];
    }
  }

  // Separate orders into rush and non-rush, preserving original indices to maintain order later
  let rushOrders = [];
  let normalOrders = [];
  
  for (let i = 0; i < orders.length; i++) {
    const order = orders[i];
    if (order.rush) {
      rushOrders.push({ id: order.id, originalIndex: i, items: order.items });
    } else {
      normalOrders.push({ id: order.id, originalIndex: i, items: order.items });
    }
  }

  // Process rush orders first (preserving their arrival order)
  const results = new Array(orders.length).fill(null);
  
  function processOrder(orderObj) {
    const { id, originalIndex, items } = orderObj;
    
    // Calculate total required quantity per SKU for this order
    const neededMap = {};
    let canFulfill = true;
    const missing = {};

    for (const [sku, qty] of items) {
      if (!neededMap[sku]) {
        neededMap[sku] = 0;
      }
      neededMap[sku] += qty;
      
      if (currentStock[sku] < neededMap[sku]) {
        canFulfill = false;
        // Calculate deficit for this specific SKU in the context of current stock
        missing[sku] = neededMap[sku] - currentStock[sku];
      }
    }

    if (canFulfill) {
      // Deduct stock
      for (const [sku, qty] of items) {
        currentStock[sku] -= qty;
      }
      results[originalIndex] = { id, status: "shipped", short: {} };
    } else {
      // Cannot fulfill, record waiting status with missing map
      // Filter out SKUs that are not missing (quantity 0) to keep it clean? 
      // The prompt says "including every deficit". Usually implies only the ones we need but can't get.
      // If an item is fully available, it's not a deficit.
      const finalMissing = {};
      for (const sku in missing) {
        if (missing[sku] > 0) {
          finalMissing[sku] = missing[sku];
        }
      }
      results[originalIndex] = { id, status: "waiting", short: finalMissing };
    }
  }

  // Process Rush Orders
  rushOrders.forEach(order => processOrder(order));

  // Process Normal Orders
  normalOrders.forEach(order => processOrder(order));

  // Prepare remaining stock map with all original keys
  const remaining = {};
  for (const sku in currentStock) {
    if (currentStock.hasOwnProperty(sku)) {
      remaining[sku] = currentStock[sku];
    }
  }
  
  // Ensure all original stock keys are present even if zero
  for (const sku in stock) {
    if (!remaining.hasOwnProperty(sku)) {
      remaining[sku] = 0;
    }
  }

  return { results, remaining };
}