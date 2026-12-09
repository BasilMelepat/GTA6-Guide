import mongoose, { type Model, type InferSchemaType } from 'mongoose';
const { Schema, model, models } = mongoose;

/** Links a shared account to the sync code that holds its GTA VI progress. Kept apart from `users` so the RDR2 app never sees it. */
const profileSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, required: true, unique: true },
    profileId: { type: String, required: true, unique: true },
  },
  { timestamps: true, collection: 'gta6profiles' },
);

export type Gta6ProfileRecord = InferSchemaType<typeof profileSchema>;
export const Gta6Profile: Model<Gta6ProfileRecord> =
  (models.Gta6Profile as Model<Gta6ProfileRecord> | undefined) ?? model<Gta6ProfileRecord>('Gta6Profile', profileSchema);
