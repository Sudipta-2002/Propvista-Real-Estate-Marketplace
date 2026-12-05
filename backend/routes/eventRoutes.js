const express = require('express');
const jwt = require('jsonwebtoken');
const { User } = require('../models/User');
const { addSseClient } = require('../utils/realtimeHub');

const router = express.Router();

/**
 * @desc    Real-time Server-Sent Events (SSE) stream for live updates across the app
 * @route   GET /api/events
 * @access  Public (guests receive public events; ?token=JWT adds role & user-scoped events)
 */
router.get('/', async (req, res) => {
  let authUser = null;
  const rawToken =
    (typeof req.query.token === 'string' && req.query.token) ||
    (req.headers.authorization?.startsWith('Bearer ')
      ? req.headers.authorization.split(' ')[1]
      : '');

  if (rawToken) {
    try {
      const decoded = jwt.verify(rawToken, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id)
        .select('_id role isBlocked isSuspended')
        .lean();
      if (user && !user.isBlocked && !user.isSuspended) {
        authUser = user;
      }
    } catch {
      authUser = null;
    }
  }

  addSseClient(req, res, authUser);
});

module.exports = router;
