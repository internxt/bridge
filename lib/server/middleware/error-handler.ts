/**
 * @module inxt-bridge/server/middleware/error-handler
 */

import { ErrorRequestHandler } from 'express';
import { HTTPError } from '../error-types';

interface Logger {
  error: (message: string, ...args: unknown[]) => void;
}

function ErrorHandlerFactory(options: { logger?: Logger }): ErrorRequestHandler {
  const log: Logger = options.logger ?? console;

  return function errorhandler(err, req, res, next) {
    if (err) {
      if (res.headersSent) {
        return next(err);
      }

      const statusCode = err instanceof HTTPError ? err.statusCode : 500;
      if (statusCode >= 500) {
        log.error('request error: %s', err.message);
        log.error(err.stack);
      }

      return res.status(statusCode).send({ error: err.message });
    }
    next();
  };
}

export { ErrorHandlerFactory };
