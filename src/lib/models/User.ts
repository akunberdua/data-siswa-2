import mongoose, { Schema, Document } from 'mongoose';

export interface IUser extends Document {
  name: string;
  nisn?: string;
  email: string;
  password?: string;
  image?: string;
  role: 'siswa' | 'admin';
  isVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, required: true },
    nisn: { type: String, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String },
    image: { type: String },
    role: { type: String, enum: ['siswa', 'admin'], default: 'siswa' },
    isVerified: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// Prevent stale Mongoose schema in Next.js dev hot-reload
if (mongoose.models.User && !mongoose.models.User.schema.paths.password) {
  delete mongoose.models.User;
}

export default mongoose.models.User || mongoose.model<IUser>('User', UserSchema);
