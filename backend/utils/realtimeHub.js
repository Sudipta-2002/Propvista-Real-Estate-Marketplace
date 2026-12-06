const clients = new Map();
let nextClientSeq = 1;

const toIdString = (val) => {
  if (!val) return '';
  if (typeof val === 'string') return val;
  if (val._id) return String(val._id);
  return String(val);
};

const extractUserIds = (ids = []) => {
  const unique = new Set();
  ids.forEach((item) => {
    const idStr = toIdString(item);
    if (idStr) unique.add(idStr);
  });
  return Array.from(unique);
};

/**
 * Convert raw IDs / populated docs into unique `'user:<id>'` audience tags.
 */
const buildUserAudiences = (ids = []) => extractUserIds(ids).map((id) => `user:${id}`);

/**
 * Register an SSE client stream with periodic heartbeat and clean disconnect cleanup.
 */
const addSseClient = (req, res, authUser = null) => {
  const clientId = nextClientSeq++;

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  if (typeof res.flushHeaders === 'function') {
    res.flushHeaders();
  }

  const role = authUser?.role || null;
  const userId = authUser?._id ? String(authUser._id) : null;

  clients.set(clientId, {
    res,
    userId,
    role,
    isAdmin: role === 'Admin' || role === 'Super Admin',
    isSuperAdmin: role === 'Super Admin',
  });

  res.write(`event: connected\ndata: ${JSON.stringify({ ok: true, ts: Date.now() })}\n\n`);

  const heartbeat = setInterval(() => {
    try {
      res.write(': ping\n\n');
    } catch {
      clearInterval(heartbeat);
      clients.delete(clientId);
    }
  }, 25000);

  req.on('close', () => {
    clearInterval(heartbeat);
    clients.delete(clientId);
  });
};

/**
 * Broadcast a typed marketplace event to matching SSE clients.
 * Supported audiences: 'public', 'admins', 'superadmin', 'user:<id>'.
 */
const emitRealtimeEvent = ({ type, payload = {}, audiences = ['public'] }) => {
  if (!type || clients.size === 0) return;

  const audienceSet = new Set(audiences.filter(Boolean));
  const includePublic = audienceSet.has('public');
  const includeAdmins = audienceSet.has('admins');
  const includeSuperAdmin = audienceSet.has('superadmin');

  const frame = `event: marketplace\ndata: ${JSON.stringify({
    type,
    payload,
    ts: Date.now(),
  })}\n\n`;

  for (const [clientId, client] of clients.entries()) {
    const matches =
      includePublic ||
      (includeAdmins && client.isAdmin) ||
      (includeSuperAdmin && client.isSuperAdmin) ||
      (client.userId && audienceSet.has(`user:${client.userId}`));

    if (!matches) continue;

    try {
      client.res.write(frame);
    } catch {
      clients.delete(clientId);
    }
  }
};

module.exports = {
  addSseClient,
  emitRealtimeEvent,
  buildUserAudiences,
  extractUserIds,
};
