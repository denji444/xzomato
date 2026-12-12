import mongoose, { Schema, model, models, Types } from "mongoose";

export type OrderStatus = "Placed" | "Preparing" | "Out for Delivery" | "Delivered" | "Cancelled";
export interface OrderItem { menuItemId: Types.ObjectId; name: string; price: number; quantity: number; image: string }
export interface IOrder {
  orderNumber: string; userId: Types.ObjectId; restaurantId: Types.ObjectId; items: OrderItem[];
  subtotal: number; deliveryFee: number; discount: number; totalAmount: number; cookingInstructions: string;
  deliveryAddress: { address: string; lat: number; lng: number }; distanceKm: number; estimatedMins: number;
  status: OrderStatus; rider: { name: string; phone: string; currentLat: number; currentLng: number };
  statusTimeline: { status: OrderStatus; timestamp: Date }[];
  archivedAt?: Date | null;
}
const ItemSchema = new Schema<OrderItem>({ menuItemId: Schema.Types.ObjectId, name: String, price: Number, quantity: Number, image: String }, { _id: false });
const TimelineSchema = new Schema<{ status: OrderStatus; timestamp: Date }>({ status: String, timestamp: { type: Date, default: Date.now } }, { _id: false });
const OrderSchema = new Schema<IOrder>({
  orderNumber: { type: String, required: true, unique: true }, userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  restaurantId: { type: Schema.Types.ObjectId, ref: "Restaurant", required: true }, items: [ItemSchema],
  subtotal: Number, deliveryFee: Number, discount: Number, totalAmount: Number, cookingInstructions: String,
  deliveryAddress: { address: String, lat: Number, lng: Number }, distanceKm: Number, estimatedMins: Number,
  status: { type: String, enum: ["Placed", "Preparing", "Out for Delivery", "Delivered", "Cancelled"], default: "Placed", index: true },
  rider: { name: String, phone: String, currentLat: Number, currentLng: Number }, statusTimeline: [TimelineSchema],
  archivedAt: { type: Date, default: null, index: true },
}, { timestamps: true });

const Order = (models.Order as mongoose.Model<IOrder>) || model<IOrder>("Order", OrderSchema);
export default Order;
