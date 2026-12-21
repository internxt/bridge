import { Schema, Connection } from "mongoose";
import { validate as uuidValidate, version as uuidVersion } from "uuid";

interface IShard {
    hash: string;
    uuid?: string;
    contracts: { nodeID: string; contract: Record<string, any> }[];
    trees: { nodeID: string; tree: any[] }[];
    challenges: { nodeID: string; challenge: Record<string, any> }[];
    meta: { nodeID: string; meta: Record<string, any> }[];
}

const ShardSchema = new Schema<IShard>({
    hash: { type: String, required: true, unique: true },
    uuid: {
        type: String,
        required: false,
        validate: {
            validator: (value: string) =>
                uuidValidate(value) && uuidVersion(value) === 4,
            message: "Invalid UUID",
        },
    },
    contracts: [
        { nodeID: { type: String }, contract: { type: Object }, _id: false },
    ],
    trees: [{ nodeID: { type: String }, tree: { type: Array }, _id: false }],
    challenges: [
        { nodeID: { type: String }, challenge: { type: Object }, _id: false },
    ],
    meta: [{ nodeID: { type: String }, meta: { type: Object }, _id: false }],
});

ShardSchema.index({ hash: 1 });
ShardSchema.index({ "contracts.nodeID": 1 });
ShardSchema.index({ "contracts.contract.store_end": 1 });

ShardSchema.set("toObject", {
    transform: (doc: any, ret: Record<string, any>) => {
        delete ret.__v;
        delete ret._id;

        doc.contracts = doc.contracts || [];
        doc.trees = doc.trees || [];
        doc.challenges = doc.challenges || [];
        doc.meta = doc.meta || [];

        ret.contracts = {};
        ret.trees = {};
        ret.challenges = {};
        ret.meta = {};

        for (const { nodeID, contract } of doc.contracts) {
            ret.contracts[nodeID] = contract;
        }
        for (const { nodeID, tree } of doc.trees) {
            ret.trees[nodeID] = tree;
        }
        for (const { nodeID, challenge } of doc.challenges) {
            ret.challenges[nodeID] = challenge;
        }
        for (const { nodeID, meta } of doc.meta) {
            ret.meta[nodeID] = meta;
        }
    },
});

export = (connection: Connection) =>
    connection.model<IShard>("Shard", ShardSchema);
