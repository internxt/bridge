import { Schema, Connection, Types } from "mongoose";
import { isHexaString } from "./utils";

const ms = require("ms");
const mimetypes = require("mime-db");

const isValidIndex = (index?: string): boolean =>
    index ? index.length === 64 && isHexaString(index) : true;

interface IBucketEntry {
    index?: string;
    frame: Types.ObjectId;
    bucket: Types.ObjectId;
    mimetype: string;
    name?: string;
    renewal: Date;
    created: Date;
    hmac?: { value: string; type: string };
    erasure?: { type: string };
    version: number;
    size: number;
}

const BucketEntrySchema = new Schema<IBucketEntry>({
    index: {
        type: String,
        validate: {
            validator: (value: string) => isValidIndex(value),
            message: "Invalid index",
        },
    },
    frame: { type: Schema.Types.ObjectId, ref: "Frame" },
    bucket: { type: Schema.Types.ObjectId, ref: "Bucket" },
    mimetype: {
        type: String,
        enum: Object.keys(mimetypes),
        default: "application/octet-stream",
        required: true,
    },
    name: { type: String },
    renewal: { type: Date, default: () => Date.now() + ms("90d") },
    created: { type: Date, default: Date.now },
    hmac: {
        value: { type: String },
        type: { type: String },
    },
    erasure: {
        type: { type: String },
    },
    version: { type: Number, default: 1 },
    size: { type: Number, default: 0 },
});

BucketEntrySchema.virtual("filename").get(function () {
    return this.name || this.frame;
});

BucketEntrySchema.index({ bucket: 1 });
BucketEntrySchema.index({ created: 1 });

BucketEntrySchema.set("read", "secondaryPreferred");

BucketEntrySchema.set("toObject", {
    virtuals: true,
    transform: (_doc: any, ret: Record<string, any>) => {
        delete ret.__v;
        delete ret._id;
        delete ret.name;
    },
});

export = (connection: Connection) =>
    connection.model<IBucketEntry>("BucketEntry", BucketEntrySchema);
