import { Schema, Connection, Types } from "mongoose";

interface IFileState {
    bucketEntry: Types.ObjectId;
    storage: "hot" | "cold";
    lastAccessDate: Date;
    created: Date;
}

const FileStateSchema = new Schema<IFileState>({
    bucketEntry: {
        type: Schema.Types.ObjectId,
        ref: "BucketEntry",
        required: true,
        unique: true,
    },
    storage: {
        type: String,
        enum: ["hot", "cold"],
        default: "hot",
        required: true,
        index: true,
    },
    lastAccessDate: { type: Date, required: true, index: true },
    created: { type: Date, default: Date.now },
});

FileStateSchema.set("read", "secondaryPreferred");
FileStateSchema.index({ storage: 1, lastAccessDate: 1 });

export = (connection: Connection) =>
    connection.model<IFileState>("FileState", FileStateSchema);
