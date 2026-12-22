function minutes(time) {
  const [hours, mins] = time.split(":").map(Number);
  return hours * 60 + mins;
}

// O(n) expected time: each order enters and leaves the window at most once.
// O(u) space for the u distinct customers in the current window.
export function firstBurstCustomer(orders, k, windowMins) {
  const counts = new Map();
  let left = 0;

  for (const { customerId, time } of orders) {
    const now = minutes(time);
    // An order exactly windowMins old is already outside the window.
    while (now - minutes(orders[left].time) >= windowMins) {
      const id = orders[left].customerId;
      const remaining = counts.get(id) - 1;
      if (remaining === 0) counts.delete(id);
      else counts.set(id, remaining);
      left++;
    }

    const count = (counts.get(customerId) ?? 0) + 1;
    if (count === k) return customerId;
    counts.set(customerId, count);
  }

  return null;
}
