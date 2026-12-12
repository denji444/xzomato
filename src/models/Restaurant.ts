import mongoose, { Schema, model, models } from "mongoose";

export interface IRestaurant {
  name: string; slug: string; description: string; cuisines: string[]; rating: number; reviewCount: number;
  deliveryTimeMins: number; costForTwo: number; isPureVeg: boolean; offerText: string; isOpen: boolean;
  coverImage: string; location: { address: string; area: string; city: string; lat: number; lng: number };
}
const RestaurantSchema = new Schema<IRestaurant>({
  name: { type: String, required: true }, slug: { type: String, required: true, unique: true, index: true },
  description: String, cuisines: [String], rating: Number, reviewCount: Number, deliveryTimeMins: Number,
  costForTwo: Number, isPureVeg: Boolean, offerText: String, isOpen: { type: Boolean, default: true }, coverImage: String,
  location: { address: String, area: String, city: String, lat: Number, lng: Number },
}, { timestamps: true });

const Restaurant = (models.Restaurant as mongoose.Model<IRestaurant>) || model<IRestaurant>("Restaurant", RestaurantSchema);
export default Restaurant;
