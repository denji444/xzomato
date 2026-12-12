export function distanceKm(from: { lat: number; lng: number }, to: { lat: number; lng: number }) {
  const radians = (degrees: number) => degrees * Math.PI / 180;
  const latDelta = radians(to.lat - from.lat);
  const lngDelta = radians(to.lng - from.lng);
  const a = Math.sin(latDelta / 2) ** 2 + Math.cos(radians(from.lat)) * Math.cos(radians(to.lat)) * Math.sin(lngDelta / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function quoteOrder(subtotal: number, distance: number, coupon = "") {
  const deliveryFee = Math.round(49 + Math.max(0, distance - 2) * 12);
  const discount = coupon.trim().toUpperCase() === "ZOMATO50" ? Math.min(subtotal, 50) : 0;
  return { deliveryFee, discount, total: subtotal + deliveryFee - discount };
}
