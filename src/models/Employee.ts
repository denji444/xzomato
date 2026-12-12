import mongoose, { Schema, model, models } from "mongoose";

export interface IEmployee {
  name: string;
  email?: string;
  phone: string;
  position: string;
  isActive: boolean;
  notes?: string;
}

const EmployeeSchema = new Schema<IEmployee>({
  name: { type: String, required: true, trim: true },
  email: { type: String, lowercase: true, trim: true },
  phone: { type: String, required: true, trim: true },
  position: { type: String, required: true, trim: true },
  isActive: { type: Boolean, default: true, index: true },
  notes: { type: String, maxlength: 500 },
}, { timestamps: true });

const Employee = (models.Employee as mongoose.Model<IEmployee>) || model<IEmployee>("Employee", EmployeeSchema);
export default Employee;
