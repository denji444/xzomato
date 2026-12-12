import mongoose, { Schema, model, models } from "mongoose";

export type UserRole = "customer" | "admin";
export type SavedAddress = { label?: string; address: string; lat?: number; lng?: number };
export interface IUser {
  name: string;
  email: string;
  passwordHash: string;
  phone?: string;
  role: UserRole;
  isActive: boolean;
  savedAddresses: SavedAddress[];
}

const AddressSchema = new Schema<SavedAddress>({ label: String, address: { type: String, required: true }, lat: Number, lng: Number }, { _id: false });
const UserSchema = new Schema<IUser>({
  name: { type: String, required: true }, email: { type: String, required: true, unique: true, lowercase: true, index: true },
  passwordHash: { type: String, required: true }, phone: String, role: { type: String, enum: ["customer", "admin"], default: "customer" },
  isActive: { type: Boolean, default: true, index: true },
  savedAddresses: { type: [AddressSchema], default: [] },
}, { timestamps: true });

const User = (models.User as mongoose.Model<IUser>) || model<IUser>("User", UserSchema);
export default User;
