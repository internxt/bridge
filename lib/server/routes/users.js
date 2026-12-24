'use strict';

const Router = require('./index');
const log = require('../../logger');
const errors = require('../error-types');
const inherits = require('util').inherits;
const limiter = require('../limiter').DEFAULTS;
const rateLimiter = require('../middleware/rate-limiter');

/**
 * Handles endpoints for all user related operations
 * @constructor
 * @extends {Router}
 */
function UsersRouter(options) {
  if (!(this instanceof UsersRouter)) {
    return new UsersRouter(options);
  }

  Router.apply(this, arguments);

  this.getLimiter = rateLimiter(options.redis);
}

inherits(UsersRouter, Router);

/**
 * Confirms the deletion of a user account
 * @param {http.IncomingMessage} req
 * @param {http.ServerResponse} res
 * @param {Function} next
 */
UsersRouter.prototype.confirmDestroyUser = async function (req, res, next) {
  const User = this.storage.models.User;
  const Bucket = this.storage.models.Bucket;

  try {
    const user = await User.findOne({ deactivator: req.params.token });

    if (!user) {
      return next(new errors.NotFoundError('User not found'));
    }

    if (user.configuration && user.configuration.disableDeactivation) {
      return next(
        new errors.ConflictError('This account has the deactivation disabled')
      );
    }

    await Bucket.deleteMany(
      {
        userId: user.uuid,
      });
    await user.deleteOne();

    console.log('User removed: ', user.email);
    res.status(200).send(user.toObject());
  } catch (err) {
    log.error(
      '[USERS/CONFIRM_DESTROY]: Error while deactivating user: %s',
      err.message
    );

    return next(new errors.InternalError(err.message));

  }
};

/**
 * Export definitions
 * @private
 */
UsersRouter.prototype._definitions = function () {
  return [
    [
      'GET',
      '/deactivations/:token',
      this.getLimiter(limiter(5)),
      this.confirmDestroyUser,
    ],
  ];
};

module.exports = UsersRouter;
