function solve(input) {
  const { stock, orders } = input;
  const currentStock = new Map();
  for (const [sku, qty] of Object.entries(stock)) {
    currentStock.set(sku, qty);
  }

  const results = [];
  const remaining = {};

  // Separate orders into tiers
  const rushOrders = [];
  const normalOrders = [];

  for (const order of orders) {
    if (order.rush) {
      rushOrders.push(order);
    } else {
      normalOrders.push(order);
    }
  }

  const processOrders = (orderList) => {
    for (const order of orderList) {
      const orderRequirements = new Map();
      for (const [sku, qty] of order.items) {
        const currentQty = orderRequirements.get(sku) || 0;
        orderRequirements.set(sku, currentQty + qty);
      }

      let canShip = true;
      let short = {};

      for (const [sku, reqQty] of orderRequirements) {
        const available = currentStock.get(sku) || 0;
        if (available < reqQty) {
          canShip = false;
          short[sku] = reqQty - available;
        }
      }

      if (canShip) {
        for (const [sku, reqQty] of orderRequirements) {
          currentStock.set(sku, currentStock.get(sku) - reqQty);
        }
        results.push({
          id: order.id,
          status: "shipped",
          short: {}
        });
      } else {
        // Calculate shortage for all items in this order
        for (const [sku, reqQty] of orderRequirements) {
          const available = currentStock.get(sku) || 0;
          if (available < reqQty) {
            short[sku] = reqQty - available;
          }
        }
        results.push({
          id: order.id,
          status: "waiting",
          short: short
        });
      }
    }
  };

  processOrders(rushOrders);
  processOrders(normalOrders);

  // Re-map results to original order sequence
  const finalResults = [];
  let resultIdx = 0;
  const orderIds = orders.map(o => o.id);
  
  // Since we processed them in priority order, we need to map back to original indices
  // Let's rethink: the results must be in the original order.
  
  // Correct approach: Store results in a map keyed by ID
  const resultsMap = new Map();
  
  // Re-run logic to maintain order
  const stockState = new Map();
  for (const [sku, qty] of Object.entries(stock)) {
    stockState.set(sku, qty);
  }

  const processedResults = [];
  const sortedOrders = [...orders].sort((a, b) => {
    if (a.rush === b.rush) return 0;
    return a.rush ? -1 : 1;
  });

  // We need to maintain original order for the final array.
  // Let's use a temporary storage for results.
  const finalOrderResults = new Array(orders.length);
  
  // Re-calculating with correct priority and mapping
  const priorityQueue = [];
  let rushPtr = 0;
  let normalPtr = 0;
  const rushList = orders.filter(o => o.rush);
  const normalList = orders.filter(o => !o.rush);

  // Actually, the requirement says "all rush orders get a turn before ordinary orders".
  // The order within tiers is arrival order.
  const sequence = [...orders.filter(o => o.rush), ...orders.filter(o => !o.rush)];
  
  const currentStockMap = new Map();
  for (const [sku, qty] of Object.entries(stock)) {
    currentStockMap.set(sku, qty);
  }

  const resultsArr = [];
  const orderMap = new Map(); // To map order ID to its result

  for (const order of sequence) {
    const requirements = new Map();
    for (const [sku, qty] of order.items) {
      requirements.set(sku, (requirements.get(sku) || 0) + qty);
    }

    let canShip = true;
    let currentShort = {};
    for (const [sku, reqQty] of requirements) {
      const avail = currentStockMap.get(sku) || 0;
      if (avail < reqQty) {
        canShip = false;
        currentShort[sku] = reqQty - avail;
      }
    }

    if (canShip) {
      for (const [sku, reqQty] of requirements) {
        currentStockMap.set(sku, currentStockMap.get(sku) - reqQty);
      }
      orderMap.set(order.id, { id: order.id, status: "shipped", short: {} });
    } else {
      // Requirement: "short maps exactly the deficient SKUs"
      // If an item is not deficient, it shouldn't be in the map.
      const filteredShort = {};
      for (const [sku, reqQty] of requirements) {
        const avail = currentStockMap.get(sku) || 0;
        if (avail < reqQty) {
          filteredShort[sku] = reqQty - avail;
        }
      }
      orderMap.set(order.id, { id: order.id, status: "waiting", short: filteredShort });
    }
  }

  const finalResultsOrdered = orders.map(o => orderMap.get(o.id));

  // Prepare remaining
  const remainingMap = {};
  for (const [sku, qty] of Object.entries(stock)) {
    remainingMap[sku] = currentStockMap.get(sku) || 0;
  }
  // Ensure all keys from original stock are present
  for (const sku in stock) {
    if (remainingMap[sku] === undefined) remainingMap[sku] = 0;
  }

  return {
    results: finalResultsOrdered,
    remaining: remainingMap
  };
}