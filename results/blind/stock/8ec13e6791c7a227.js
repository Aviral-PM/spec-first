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

  // Ensure all original stock keys exist in currentStock even if they were zero or not present initially
  for (const sku in initialStock) {
    if (!currentStock.hasOwnProperty(sku)) {
      currentStock[sku] = 0;
    }
  }

  const results = [];

  // Separate orders into rush and non-rush tiers while preserving original index order within each tier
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

  // Process Rush Orders first, maintaining their original relative order
  for (const order of rushOrders) {
    const short = {};
    let canShip = true;

    for (const item of order.items) {
      const [sku, qty] = item;
      if (!currentStock.hasOwnProperty(sku)) {
        currentStock[sku] = 0;
      }

      if (currentStock[sku] < qty) {
        canShip = false;
        short[sku] = qty - currentStock[sku];
      } else {
        currentStock[sku] -= qty;
      }
    }

    results.push({
      id: order.id,
      status: canShip ? "shipped" : "waiting",
      short: canShip ? [] : short
    });
  }

  // Process Normal Orders next, maintaining their original relative order
  for (const order of normalOrders) {
    const short = {};
    let canShip = true;

    for (const item of order.items) {
      const [sku, qty] = item;
      if (!currentStock.hasOwnProperty(sku)) {
        currentStock[sku] = 0;
      }

      if (currentStock[sku] < qty) {
        canShip = false;
        short[sku] = qty - currentStock[sku];
      } else {
        currentStock[sku] -= qty;
      }
    }

    results.push({
      id: order.id,
      status: canShip ? "shipped" : "waiting",
      short: canShip ? [] : short
    });
  }

  return {
    results,
    remaining: currentStock
  };
}