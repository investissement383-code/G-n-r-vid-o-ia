const DAILY_FREE_LIMIT = 2;
const quotas = global.__videoQuotas || (global.__videoQuotas = new Map());

function getQuota(userId) {
  const today = new Date().toISOString().split('T')[0];
  let entry = quotas.get(userId);
  if (!entry || entry.date !== today) {
    entry = { date: today, count: 0 };
    quotas.set(userId, entry);
  }
  return entry;
}

exports.handler = async (event) => {
  const userId =
    event.headers['x-user-id'] ||
    event.headers['x-nf-client-connection-ip'] ||
    'anonymous';

  const entry = getQuota(userId);

  return {
    statusCode: 200,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      limit: DAILY_FREE_LIMIT,
      used: entry.count,
      remaining: Math.max(0, DAILY_FREE_LIMIT - entry.count)
    })
  };
};
