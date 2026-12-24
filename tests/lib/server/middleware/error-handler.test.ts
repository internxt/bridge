import { ErrorHandlerFactory } from '../../../../lib/server/middleware/error-handler';
import { NotFoundError, ServiceUnavailableError } from '../../../../lib/server/error-types';

const handle = (err: unknown, headersSent = false) => {
  const res: any = { headersSent, status: jest.fn().mockReturnThis(), send: jest.fn() };
  const next = jest.fn();

  ErrorHandlerFactory({ logger: { error: jest.fn() } })(err, {} as any, res, next);

  return { res, next };
};

describe('Error handler middleware', () => {
  it.each([
    ['an HTTP error', 404, NotFoundError()],
    ['an HTTP error above 500', 503, ServiceUnavailableError()],
    ['a database error', 500, Object.assign(new Error('failed'), { code: 50 })],
  ])('When the error is %s, then it responds with status %i', (_, expected, err) => {
    const { res } = handle(err);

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
