import mongoose, { type Model, type InferSchemaType } from 'mongoose';
const { Schema, model, models } = mongoose;

const progressSchema = new Schema(
  {
    profileId: { type: String, required: true, unique: true, index: true },
    checked: { type: [String], default: [] },
    counts: { type: Map, of: Number, default: {} },
    choices: { type: Map, of: Number, default: {} },
    clientUpdatedAt: { type: Number, required: true },
  },
  { timestamps: true, minimize: false },
);

export type ProgressDoc = InferSchemaType<typeof progressSchema>;
// Reuse the compiled model on warm serverless instances (avoids OverwriteModelError).
export const Progress: Model<ProgressDoc> = (models.Progress as Model<ProgressDoc> | undefined) ?? model<ProgressDoc>('Progress', progressSchema);
