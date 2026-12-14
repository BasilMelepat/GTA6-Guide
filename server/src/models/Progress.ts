import mongoose, { type Model, type InferSchemaType } from 'mongoose';
const { Schema, model, models } = mongoose;

/** One document per account in `gta6-progress`. Sibling guides keep their own collections (`rdr2-progress`, `bond-progress`) and share only `users`. */
const progressSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, required: true, unique: true },
    checked: { type: [String], default: [] },
    counts: { type: Map, of: Number, default: {} },
    choices: { type: Map, of: Number, default: {} },
    clientUpdatedAt: { type: Number, required: true },
  },
  { timestamps: true, minimize: false, collection: 'gta6-progress' },
);

export type ProgressDoc = InferSchemaType<typeof progressSchema>;
// Reuse the compiled model on warm serverless instances (avoids OverwriteModelError).
export const Progress: Model<ProgressDoc> = (models.Gta6Progress as Model<ProgressDoc> | undefined) ?? model<ProgressDoc>('Gta6Progress', progressSchema);
