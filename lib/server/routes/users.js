'use strict';

const Router = require('./index');
const rawbody = require('../middleware/raw-body');
const log = require('../../logger');
const errors = require('../error-types');
const inherits = require('util').inherits;
const crypto = require('crypto');
const limiter = require('../limiter').DEFAULTS;
const rateLimiter = require('../middleware/rate-limiter');
const url = require('url');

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

function validateRedirectUrl(targetUrl) {
  try {
    const parsedUrl = url.parse(targetUrl);

    return !!parsedUrl.host.match(/\.internxt\.com$/);
  } catch {
    return false;
  }
}

/**
 * Sends a user activation email
 * @private
 */
UsersRouter.prototype._dispatchActivationEmail = function (user, redir, cb) {
  // let self = this;
  // let profile = self.config.server.public || self.config.server;
  // let host = profile.host;
  let callback = cb || (() => {});
  /*
  let port = [443, 80].indexOf(profile.port) === -1 ?
    ':' + profile.port :
    '';
  let proto = self.config.server.ssl &&
    self.config.server.ssl.cert &&
    self.config.server.ssl.key ?
    'https:' :
    'http:';
  */

  if (!validateRedirectUrl(redir)) {
    redir = null;
  }

  /*
  self.mailer.dispatchSendGrid(user.email, 'confirm', {
    token: user.activator,
    redirect: redir,
    url: proto + '//' + host + port
  }, function (err) {
    if (err) {
      log.error('failed to send activation email, reason: %s', err.message);
      callback(err);
    } else {
      callback(null);
    }
  });

  */

  callback(null);
};

/**
 * Confirms a user account
 * @param {http.IncomingMessage} req
 * @param {http.ServerResponse} res
 * @param {Function} next
 */
UsersRouter.prototype.confirmActivateUser = function (req, res) {
  log.debug('activating user with token %s', req.params.token);

  if (req.query.redirect && validateRedirectUrl(req.query.redirect)) {
    return res.redirect(req.query.redirect);
  } else {
    return res.send({ status: 'activated' });
  }
};

/**
 * Reactivates a user account
 * @param {http.IncomingMessage} req
 * @param {http.ServerResponse} res
 * @param {Function} next
 */
UsersRouter.prototype.reactivateUser = async function (req, res, next) {
  const self = this;
  const User = this.storage.models.User;

  log.debug('sending account reactivation email to %s', req.body.email);

  try {
    const user = await User.findOne(
      {
        email: req.body.email,
      });

    if (!user) {
      return next(new errors.NotFoundError('User not found'));
    }

    if (user.activated) {
      return next(new errors.BadRequestError('User is already activated'));
    }

    if (!user.activator) {
      user.activator = crypto.randomBytes(256).toString('hex');
      await user.save();

      self._dispatchActivationEmail(user, req.body.redirect);

      res.status(201).send(user.toObject());
    } else {
      self._dispatchActivationEmail(user, req.body.redirect);
      res.status(201).send(user.toObject());
    }
  } catch (err) {
    return next(new errors.InternalError(err.message));
  }
};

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

    if (req.query.redirect) {
      res.redirect(req.query.redirect);
    } else {
      console.log('User removed: ', user.email);
      res.status(200).send(user.toObject());
    }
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
      'POST',
      '/activations',
      this.getLimiter(limiter(5)),
      rawbody,
      this.reactivateUser,
    ],
    [
      'GET',
      '/activations/:token',
      this.getLimiter(limiter(5)),
      this.confirmActivateUser,
    ],
    [
      'GET',
      '/deactivations/:token',
      this.getLimiter(limiter(5)),
      this.confirmDestroyUser,
    ],
  ];
};

module.exports = UsersRouter;
