import mongoose, { Document, Schema } from 'mongoose';

export interface ISite extends Document {
  siteId: string;
  originalName: string;
  url: string;
  uploadedAt: Date;
  size: number;
  inputMode: 'file' | 'code';
  category: 'meeting' | 'report';
}

const siteSchema = new Schema<ISite>({
  siteId: { type: String, required: true, unique: true },
  originalName: { type: String, required: true },
  url: { type: String, required: true },
  uploadedAt: { type: Date, default: Date.now },
  size: { type: Number, required: true },
  inputMode: { type: String, enum: ['file', 'code'], required: true },
  category: { type: String, enum: ['meeting', 'report'], required: true, default: 'report' },
});

export default mongoose.model<ISite>('Site', siteSchema);
