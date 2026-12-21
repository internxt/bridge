import { Schema, Connection, Types } from "mongoose";

interface IBucketEntryShard {
    bucketEntry: Types.ObjectId;
    shard: Types.ObjectId;
    index: number;
}

const BucketEntryShardSchema = new Schema<IBucketEntryShard>({
    bucketEntry: { type: Schema.Types.ObjectId, ref: "BucketEntry" },
    shard: { type: Schema.Types.ObjectId, ref: "Shard" },
    index: { type: Number },
});

export = (connection: Connection) =>
    connection.model<IBucketEntryShard>(
        "BucketEntryShard",
        BucketEntryShardSchema,
    );
