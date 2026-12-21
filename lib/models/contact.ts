import { Schema, Connection } from "mongoose";

const errors = require("storj-service-error-types");

interface IContact {
    _id: string;
    address: string;
    port: number;
    lastSeen: Date;
    reputation?: number;
    ip?: string;
    lastTimeout?: Date;
    timeoutRate?: number;
    responseTime?: number;
    lastContractSent?: number;
    spaceAvailable?: boolean;
    protocol: string;
    userAgent?: string;
}

const ContactSchema = new Schema<IContact>({
    _id: { type: String, required: true },
    address: { type: String, required: true },
    port: { type: Number, required: true },
    lastSeen: { type: Date, required: true },
    reputation: { type: Number, required: false },
    ip: { type: String, required: false },
    lastTimeout: { type: Date, required: false },
    timeoutRate: { type: Number, required: false },
    responseTime: { type: Number, required: false },
    lastContractSent: { type: Number, required: false },
    spaceAvailable: { type: Boolean, required: false },
    protocol: { type: String, required: true },
    userAgent: { type: String, required: false },
});

ContactSchema.index({ lastSeen: 1 });
ContactSchema.index({ responseTime: 1, spaceAvailable: 1, _id: -1 });
ContactSchema.index({ reputation: 1 });
ContactSchema.index({ address: 1 });

ContactSchema.set("toObject", {
    virtuals: true,
    transform: (_doc: any, ret: Record<string, any>) => {
        delete ret.__v;
        delete ret._id;
        delete ret.id;
    },
});

ContactSchema.virtual("nodeID").get(function () {
    return this._id;
});

ContactSchema.statics.record = async function (
    contactInfo: any,
    callback?: (err: Error | null, contact?: any) => void,
) {
    const done = callback || (() => {});

    if (!contactInfo || !contactInfo.address) {
        return callback!(
            new errors.BadRequestError("Address is expected for contact"),
        );
    }

    const contact = new this({
        _id: contactInfo.nodeID,
        protocol: contactInfo.protocol,
        userAgent: contactInfo.userAgent,
        address: contactInfo.address,
        port: contactInfo.port,
        lastSeen: contactInfo.lastSeen,
        spaceAvailable: contactInfo.spaceAvailable,
        reputation: contactInfo.reputation,
        ip: contactInfo.ip,
    });

    if (contactInfo.responseTime) {
        contact.responseTime = contactInfo.responseTime;
    }

    try {
        const updatedContact = await this.findOneAndUpdate(
            { _id: contactInfo.nodeID },
            contact,
            { upsert: true, new: true },
        );
        return done(null, updatedContact);
    } catch (err: any) {
        return done(err);
    }
};

export = (connection: Connection) =>
    connection.model<IContact>("Contact", ContactSchema);
