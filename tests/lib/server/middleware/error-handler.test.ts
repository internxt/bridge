import { ErrorHandlerFactory } from '../../../../lib/server/middleware/error-handler';

const handle = (err: unknown, headersSent = false) => {
  const res: any = { headersSent, status: jest.fn().mockReturnThis(), send: jest.fn() };
  const next = jest.fn();

  ErrorHandlerFactory({ logger: { error: jest.fn() } })(err, {} as any, res, next);

  return { res, next };
};

describe('Error handler middleware', () => {
  it.each([
    ['an HTTP status', 404, 404],
    ['a network error', 'ECONNRESET', 500],
    ['a database error', 11000, 400],
    ['below the HTTP range', 50, 500],
    ['missing', undefined, 500],
  ])('When the error code is %s, then it responds with a valid status', (_, code, expected) => {
    const { res } = handle(Object.assign(new Error('failed'), { code }));

    expect(res.status).toHaveBeenCalledWith(expected);
  });

  it('When the response was already sent, then it delegates the error without responding again', () => {
    const err = new Error('failed');

    const { res, next } = handle(err, true);

    expect(next).toHaveBeenCalledWith(err);
    expect(res.status).not.toHaveBeenCalled();
    expect(res.send).not.toHaveBeenCalled();
  });
});
