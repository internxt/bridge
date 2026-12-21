// NB: emails must conform to RFC 3969 (https://tools.ietf.org/html/rfc3696)
export const isValidEmail = (email: string): boolean =>
    /^(.{1,64}@.{1,255}|.{1,255}@heroku\.storj\.io)$/.test(email);

export const isHexaString = (value: unknown): boolean =>
    typeof value === "string" && /^[0-9a-fA-F]+$/.test(value);
