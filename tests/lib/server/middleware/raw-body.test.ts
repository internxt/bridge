import { Readable } from 'stream';

const rawBody = require('../../../../lib/server/middleware/raw-body');

const parse = async (payload: string) => {
  const req: any = Object.assign(Readable.from([Buffer.from(payload)]), { get: () => 'application/json' });

  await new Promise<void>((resolve) => rawBody(req, {}, resolve));

  return req.body;
};

describe('Raw body middleware', () => {
  it('When the body is an object, then it is parsed', async () => {
    expect(await parse('{"name":"bucket"}')).toStrictEqual({ name: 'bucket' });
  });

  it.each(['null', '[1]', '"text"', '1', 'not-json'])('When the body is %s, then it is treated as empty', async (payload) => {
    expect(await parse(payload)).toStrictEqual({});
  });
});
