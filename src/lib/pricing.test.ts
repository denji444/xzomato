import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { distanceKm, quoteOrder } from "./pricing";
import { menuForRestaurant, restaurants } from "./seed-data";

describe("order pricing", () => {
  it("calculates a finite straight-line route and applies the flat coupon once", () => {
    const distance = distanceKm({ lat: 31.52, lng: 74.358 }, { lat: 31.5148, lng: 74.3589 });
    assert.ok(distance > 0 && distance < 1);
    assert.deepEqual(quoteOrder(400, distance, "zomato50"), { deliveryFee: 49, discount: 50, total: 399 });
    assert.deepEqual(quoteOrder(20, 5, "invalid"), { deliveryFee: 85, discount: 0, total: 105 });
  });

  describe("demo catalog", () => {
    it("keeps a qualifying set of restaurants and static image paths", () => {
      assert.ok(restaurants.length >= 8 && restaurants.length <= 10);
      for (const [index, restaurant] of restaurants.entries()) {
        const menu = menuForRestaurant(index);
        assert.ok(menu.length >= 6 && menu.length <= 10);
        assert.ok(restaurant.coverImage.startsWith("/images/restaurants/"));
        assert.ok(menu.every((item) => item.image.startsWith("/images/menu/")));
      }
    });
  });
});
