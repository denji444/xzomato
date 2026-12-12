import mongoose, { Schema, model, models, Types } from "mongoose";

export interface IMenuItem {
  restaurantId: Types.ObjectId;
  name: string; description: string; category: string; price: number;
  isVeg: boolean; isBestseller: boolean; isAvailable: boolean; image: string;
}
const MenuItemSchema = new Schema<IMenuItem>({
  restaurantId: { type: Schema.Types.ObjectId, ref: "Restaurant", required: true, index: true },
  name: { type: String, required: true }, description: String, category: String, price: { type: Number, required: true, min: 0 },
  isVeg: Boolean, isBestseller: Boolean, isAvailable: { type: Boolean, default: true }, image: String,
}, { timestamps: true });

const MenuItem = (models.MenuItem as mongoose.Model<IMenuItem>) || model<IMenuItem>("MenuItem", MenuItemSchema);
export default MenuItem;
