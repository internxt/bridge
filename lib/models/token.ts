import crypto from "crypto";
import { Schema, Connection, Types } from "mongoose";

const ms = require("ms");

const TOKEN_TTL = ms("1h");

const generateToken = (): string => {
    const rbytes = crypto.randomBytes(512);
    const tstamp = Buffer.from(Date.now().toString());

    return crypto
        .createHash("sha256")
        .update(Buffer.concat([rbytes, tstamp]))
        .digest("hex");
};

interface IToken {
    _id: string;
    bucket: Types.ObjectId;
    expires: Date;
    operation: "PUSH" | "PULL";
}

const TokenSchema = new Schema<IToken>({
    _id: { type: String, required: true },
    bucket: { type: Schema.Types.ObjectId, ref: "Bucket", required: true },
    expires: { type: Date, default: Date.now, required: true },
    operation: { type: String, enum: ["PUSH", "PULL"], required: true },
});

TokenSchema.set("read", "secondaryPreferred");

TokenSchema.set("toObject", {
    virtuals: true,
    transform: (_doc: any, ret: Record<string, any>) => {
        delete ret.__v;
        delete ret._id;
    },
});

TokenSchema.virtual("token").get(function () {
    return this._id;
});

TokenSchema.methods.expire = async function (callback: (err?: Error) => void) {
    this.expires = Date.now();

    try {
        await this.save();
        callback();
    } catch (err: any) {
        callback(err);
    }
};

TokenSchema.statics.create = async function (
    bucket: { _id: Types.ObjectId },
    operation: IToken["operation"],
    callback: (err: Error | null, token?: any) => void,
) {
    const token = new this({
        bucket: bucket._id,
        _id: generateToken(),
        expires: Date.now() + TOKEN_TTL,
        operation,
    });

    try {
        await token.save();
        callback(null, token);
    } catch (err: any) {
        callback(err);
    }
};

TokenSchema.statics.lookup = async function (
    tokenString: string,
    callback: (err: Error | null, token?: any) => void,
) {
    try {
        const token = await this.findOne({ _id: tokenString });

        if (!token) {
            return callback(new Error("Invalid or expired token"));
        }

        callback(null, token);
    } catch (err: any) {
        callback(err);
    }
};

export = (connection: Connection) =>
    connection.model<IToken>("Token", TokenSchema);
