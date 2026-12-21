import { Schema, Connection, Types } from "mongoose";

interface IPointer {
    index: number;
    hash: string;
    parity: boolean;
    size: number;
    tree: string[];
    challenges: string[];
    frame: Types.ObjectId;
}

const PointerSchema = new Schema<IPointer>({
    index: { type: Number, required: true },
    hash: { type: String, required: true },
    parity: { type: Boolean, required: false, default: false },
    size: { type: Number, required: true },
    tree: [{ type: String }],
    challenges: [{ type: String }],
    frame: { type: Schema.Types.ObjectId, ref: "Frame" },
});

PointerSchema.index({ hash: 1 });

PointerSchema.set("toObject", {
    transform: (doc: any, ret: Record<string, any>) => {
        delete ret.__v;
        delete ret._id;
        ret.id = doc._id;
    },
});

export = (connection: Connection) =>
    connection.model<IPointer>("Pointer", PointerSchema);
