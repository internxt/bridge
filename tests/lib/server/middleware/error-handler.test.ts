import { ErrorHandlerFactory } from '../../../../lib/server/middleware/error-handler';

const handle = (err: unknown) => {
  const res: any = { status: jest.fn().mockReturnThis(), send: jest.fn() };

  ErrorHandlerFactory({ logger: { error: jest.fn() } })(err, {} as any, res, jest.fn());

  return res;
};

describe('Error handler middleware', () => {
  it.each([
    ['an HTTP status', 404, 404],
    ['a network error', 'ECONNRESET', 500],
    ['a database error', 11000, 400],
    ['missing', undefined, 500],
  ])('When the error code is %s, then it responds with a valid status', (_, code, expected) => {
    const res = handle(Object.assign(new Error('failed'), { code }));

    expect(res.status).toHaveBeenCalledWith(expected);
  });
});
