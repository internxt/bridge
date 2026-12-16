'use strict';

const Analytics = require('analytics-node');
const Config = require('./config');
const program = require('commander');
const log = require('./logger');

/* SETUP */
const config = new Config(process.env.NODE_ENV || 'develop', program.Config, program.datadir);

function identifyReferral(userId, traits) {
  const segmentKey = process.env.NODE_ENV === 'development' ? config.api_keys.segment_test : config.api_keys.segment;
  const analytics = new Analytics(segmentKey, { flushAt: 1 });

  try {
    analytics.identify({ userId, traits });
  } catch (err) {
    log.error(`[Analytics] Identify Referrals. Error: ${err.message}`);
  }
}

function trackUserActivated(userId, email) {
  const segmentKey = process.env.NODE_ENV === 'development' ? config.api_keys.segment_test : config.api_keys.segment;
  const analytics = new Analytics(segmentKey, { flushAt: 1 });

  analytics.identify({
    userId,
    traits: {
      email
    }
  });

  analytics.track({
    userId,
    event: 'User Activated',
    properties: {
      email
    }
  });
}


module.exports = {
  trackUserActivated,
  identifyReferral
};