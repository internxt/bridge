import assert from "assert";
import { Schema, Connection } from "mongoose";
import { isValidEmail } from "./utils";

const elliptic = require("elliptic");
const ecdsa = new elliptic.ec(elliptic.curves.secp256k1);

interface IPublicKey {
    _id: string;
    user: string;
    label: string;
}

const PublicKeySchema = new Schema<IPublicKey>({
    _id: { type: String, required: true },
    user: {
        type: String,
        ref: "User",
        validate: {
            validator: (value: string) => isValidEmail(value),
            message: "Invalid user email address",
        },
    },
    label: { type: String },
});

PublicKeySchema.index({ user: 1 });

PublicKeySchema.set("read", "secondaryPreferred");

PublicKeySchema.set("toObject", {
    virtuals: true,
    transform: (_doc: any, ret: Record<string, any>) => {
        delete ret.__v;
        delete ret._id;
    },
});

PublicKeySchema.virtual("key").get(function () {
    return this._id;
});

PublicKeySchema.statics.validate = function (pubkey: string) {
    assert(
        pubkey.length === pubkey.split(":").join("").length,
        'Must not contain non-hexidecimal characters like ":"',
    );

    const key = ecdsa.keyFromPublic(
        Buffer.from(pubkey, "hex").toString("hex"),
        "hex",
    );

    assert.ok(key.pub, "Invalid public key supplied");

    return key;
};

export = (connection: Connection) =>
    connection.model<IPublicKey>("PublicKey", PublicKeySchema);
