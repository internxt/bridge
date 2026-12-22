import { Schema, Connection, Types } from "mongoose";
import { isValidEmail } from "./utils";

interface IFrame {
    created: Date;
    user: string;
    locked: boolean;
    size: number;
    storageSize: number;
    shards: Types.ObjectId[];
    bucketEntry: Types.ObjectId;
}

const FrameSchema = new Schema<IFrame>({
    created: { type: Date, default: Date.now },
    user: {
        type: String,
        ref: "User",
        validate: {
            validator: (value: string) => isValidEmail(value),
            message: "Invalid user email address",
        },
    },
    locked: { type: Boolean, default: false },
    size: { type: Number, default: 0 },
    storageSize: { type: Number, default: 0 },
    shards: [{ type: Schema.Types.ObjectId, ref: "Pointer" }],
    bucketEntry: { type: Schema.Types.ObjectId, ref: "BucketEntry" },
});

FrameSchema.index({ user: 1 });

FrameSchema.set("toObject", {
    transform: (doc: any, ret: Record<string, any>) => {
        delete ret.__v;
        delete ret._id;
        ret.id = doc._id;
    },
});

export = (connection: Connection) =>
    connection.model<IFrame>("Frame", FrameSchema);
