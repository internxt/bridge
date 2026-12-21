import { Schema, Connection } from "mongoose";

const MIRROR_TTL_SECONDS = 2592000; // 30 days

interface IMirror {
    created: Date;
    shardHash: string;
    contact: string;
    contract: Record<string, any>;
    token?: string;
    isEstablished: boolean;
}

const MirrorSchema = new Schema<IMirror>({
    created: { type: Date, default: Date.now, expires: MIRROR_TTL_SECONDS },
    shardHash: { type: String, required: true },
    contact: { type: String, ref: "Contact", required: true },
    contract: { type: Object, required: true },
    token: { type: String, required: false },
    isEstablished: { type: Boolean, default: false },
});

MirrorSchema.index({ shardHash: 1, isEstablished: -1 });

MirrorSchema.set("toObject", {
    virtuals: true,
    transform: (_doc: any, ret: Record<string, any>) => {
        delete ret.__v;
        delete ret._id;
    },
});

export = (connection: Connection) =>
    connection.model<IMirror>("Mirror", MirrorSchema);
