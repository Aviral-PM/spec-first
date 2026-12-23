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
  const orderSkus = new Set();
  for (const order of orders) {
    for (const item of order.items) {
      orderSkus.add(item[0]);
    }
  }
  for (const sku of orderSkus) {
    if (!(sku in currentStock)) {
      currentStock[sku] = 0;
    }
  }

  const results = [];

  // Process orders: Rush orders first, then non-rush, maintaining original relative order within tiers
  const rushOrders = [];
  const normalOrders = [];

  for (let i = 0; i < orders.length; i++) {
    if (orders[i].rush) {
      rushOrders.push(orders[i]);
    } else {
      normalOrders.push(orders[i]);
    }
  }

  // Process Rush Orders first
  for (const order of rushOrders) {
    const short = {};
    let canShip = true;

    for (const item of order.items) {
      const sku = item[0];
      const qty = item[1];
      
      if (currentStock[sku] >= qty) {
        currentStock[sku] -= qty;
      } else {
        canShip = false;
        short[sku] = qty - currentStock[sku];
      }
    }

    if (canShip) {
      results.push({ id: order.id, status: "shipped", short: {} });
    } else {
      results.push({ id: order.id, status: "waiting", short: short });
    }
  }

  // Process Normal Orders next
  for (const order of normalOrders) {
    const short = {};
    let canShip = true;

    for (const item of order.items) {
      const sku = item[0];
      const qty = item[1];
      
      if (currentStock[sku] >= qty) {
        currentStock[sku] -= qty;
      } else {
        canShip = false;
        short[sku] = qty - currentStock[sku];
      }
    }

    if (canShip) {
      results.push({ id: order.id, status: "shipped", short: {} });
    } else {
      results.push({ id: order.id, status: "waiting", short: short });
    }
  }

  // Ensure remaining stock has all original keys
  const remaining = {};
  for (const sku in initialStock) {
    if (initialStock.hasOwnProperty(sku)) {
      remaining[sku] = currentStock[sku];
    }
  }

  return { results, remaining };
}