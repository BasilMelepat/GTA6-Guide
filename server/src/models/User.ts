import mongoose, { type HydratedDocument, type InferSchemaType, type Model } from 'mongoose';
const { Schema, model, models } = mongoose;

/**
 * Shared with the RDR2 guide: both servers read and write the same `users` collection.
 * Only the fields the accounts flow needs are declared. Fields owned by the other app
 * (ticks, progressUpdatedAt) are left untouched. Indexes are managed by the RDR2 server,
 * so autoIndex is off here to avoid creating conflicting ones.
 */
const userSchema = new Schema(
  {
    email: { type: String, required: true, lowercase: true, trim: true },
    name: { type: String, trim: true, maxlength: 60 },
    passwordHash: { type: String, required: true, select: false },
  },
  { timestamps: true, collection: 'users', autoIndex: false },
);

export type UserRecord = InferSchemaType<typeof userSchema>;
export type UserDoc = HydratedDocument<UserRecord>;
export const User: Model<UserRecord> = (models.User as Model<UserRecord> | undefined) ?? model<UserRecord>('User', userSchema);
