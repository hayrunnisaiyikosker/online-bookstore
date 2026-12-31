import { Schema, model, type InferSchemaType } from "mongoose";

const addressSchema = new Schema({
  line: { type: String, required: true },
  city: { type: String, required: true },
  postalCode: { type: String, required: true },
  country: { type: String, required: true },
});

const userSchema = new Schema(
  {
    fullName: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ["CUSTOMER", "ADMIN"], default: "CUSTOMER", required: true },
    phone: String,
    preferences: { type: Schema.Types.Mixed, default: {} },
    addresses: { type: [addressSchema], default: [] },
  },
  { timestamps: { createdAt: true, updatedAt: false }, minimize: false },
);

export const User = model("User", userSchema);

type UserFields = InferSchemaType<typeof userSchema> & { _id: unknown };

// The only shape of a user that may leave this service: no password hash.
export function toPublicUser(user: UserFields) {
  return {
    id: String(user._id),
    fullName: user.fullName,
    email: user.email,
    role: user.role,
  };
}


// What users see about themselves.
export function toProfile(user: UserFields) {
  return {
    ...toPublicUser(user),
    phone: user.phone ?? null,
    addresses: user.addresses.map(({ line, city, postalCode, country }) => ({
      line,
      city,
      postalCode,
      country,
    })),
    preferences: user.preferences,
    createdAt: user.createdAt,
  };
}