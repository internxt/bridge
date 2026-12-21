import { Schema, Connection } from "mongoose";
import { isValidEmail } from "./utils";

interface IUserNonce {
    user: string;
    nonce: string;
    timestamp: Date;
}

const UserNonceSchema = new Schema<IUserNonce>({
    user: {
        type: String,
        ref: "User",
        required: true,
        validate: {
            validator: (value: string) => isValidEmail(value),
            message: "Invalid user email address",
        },
    },
    nonce: { type: String, required: true },
    timestamp: { type: Date, default: Date.now, expires: "5m" },
});

UserNonceSchema.index({ user: 1, nonce: 1 }, { unique: true });

UserNonceSchema.set("toObject", {
    transform: (_doc: any, ret: Record<string, any>) => {
        delete ret.__v;
        delete ret._id;
    },
});

export = (connection: Connection) =>
    connection.model<IUserNonce>("UserNonce", UserNonceSchema);
