import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "../src/models/User";
import Restaurant from "../src/models/Restaurant";
import MenuItem from "../src/models/MenuItem";
import Order from "../src/models/Order";
import { restaurants, menuForRestaurant } from "../src/lib/seed-data";

async function seed() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("Set MONGODB_URI in .env before running the seed script.");
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  if (!adminPassword) throw new Error("Set SEED_ADMIN_PASSWORD in .env before running the seed script.");
  await mongoose.connect(uri);
  try {
    await Promise.all([User.deleteMany({}), Restaurant.deleteMany({}), MenuItem.deleteMany({}), Order.deleteMany({})]);
    const [customer, admin] = await Promise.all([
      User.create({ name: "Demo Customer", email: "demo@xzomato.com", passwordHash: await bcrypt.hash("Demo@1234", 12), phone: "+92 300 5550101", role: "customer" }),
      User.create({ name: "Demo Admin", email: "admin@xzomato.com", passwordHash: await bcrypt.hash(adminPassword, 12), phone: "+92 300 5550102", role: "admin" }),
    ]);
    const seededRestaurants = await Restaurant.insertMany(restaurants);
    const menus = await MenuItem.insertMany(seededRestaurants.flatMap((restaurant, index) =>
      menuForRestaurant(index).map((item) => ({ ...item, restaurantId: restaurant._id }))
    ));
    const itemAt = (restaurantIndex: number, itemIndex: number) => menus[restaurantIndex * 9 + itemIndex];
    const deliveredDate = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000);
    const activeDate = new Date(Date.now() - 22 * 60 * 1000);
    const makeItems = (restaurantIndex: number, itemIndexes: number[]) => itemIndexes.map((itemIndex) => {
      const item = itemAt(restaurantIndex, itemIndex);
      return { menuItemId: item._id, name: item.name, price: item.price, quantity: 1, image: item.image };
    });
    await Order.insertMany([
      {
        orderNumber: "ZMT-10042", userId: customer._id, restaurantId: seededRestaurants[0]._id,
        items: makeItems(0, [0, 6]), subtotal: itemAt(0, 0).price + itemAt(0, 6).price, deliveryFee: 59, discount: 50,
        totalAmount: itemAt(0, 0).price + itemAt(0, 6).price + 9, cookingInstructions: "Less spicy, please.",
        deliveryAddress: { address: "Block C, Gulberg III, Lahore", lat: 31.5148, lng: 74.3589 },
        distanceKm: 1.1, estimatedMins: 23, status: "Delivered", rider: { name: "Adeel Khan", phone: "+92 300 1234567", currentLat: 31.5148, currentLng: 74.3589 },
        statusTimeline: ["Placed", "Preparing", "Out for Delivery", "Delivered"].map((status, index) => ({ status, timestamp: new Date(deliveredDate.getTime() + index * 10 * 60 * 1000) })),
        createdAt: deliveredDate, updatedAt: new Date(deliveredDate.getTime() + 40 * 60 * 1000),
      },
      {
        orderNumber: "ZMT-10043", userId: customer._id, restaurantId: seededRestaurants[1]._id,
        items: makeItems(1, [0, 5]), subtotal: itemAt(1, 0).price + itemAt(1, 5).price, deliveryFee: 69, discount: 0,
        totalAmount: itemAt(1, 0).price + itemAt(1, 5).price + 69, cookingInstructions: "",
        deliveryAddress: { address: "Main Boulevard, Gulberg, Lahore", lat: 31.5234, lng: 74.3618 },
        distanceKm: 2.8, estimatedMins: 29, status: "Out for Delivery",
        rider: { name: "Adeel Khan", phone: "+92 300 1234567", currentLat: 31.5194, currentLng: 74.354 },
        statusTimeline: ["Placed", "Preparing", "Out for Delivery"].map((status, index) => ({ status, timestamp: new Date(activeDate.getTime() + index * 8 * 60 * 1000) })),
        createdAt: activeDate, updatedAt: new Date(),
      },
    ]);
    console.log(`Seeded ${seededRestaurants.length} restaurants, ${menus.length} menu items, and 2 demo orders.`);
    console.log("Demo customer: demo@xzomato.com / Demo@1234");
    console.log("Admin email: admin@xzomato.com (password is the value of SEED_ADMIN_PASSWORD)");
    void admin;
  } finally {
    await mongoose.disconnect();
  }
}

seed().catch((error: unknown) => {
  console.error("Seed failed:", error);
  process.exitCode = 1;
});
