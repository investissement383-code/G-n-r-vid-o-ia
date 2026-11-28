const { fal } = require('@fal-ai/client');

const DAILY_FREE_LIMIT = 2;
const FAL_VIDEO_MODEL = process.env.FAL_VIDEO_MODEL || 'fal-ai/veo3.1/fast';
const quotas = global.__videoQuotas || (global.__videoQuotas = new Map());

if (process.env.FAL_KEY) {
  fal.config({ credentials: process.env.FAL_KEY });
}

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
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  try {
    const { prompt, aspectRatio = '16:9' } = JSON.parse(event.body || '{}');
    const userId =
      event.headers['x-user-id'] ||
      event.headers['x-nf-client-connection-ip'] ||
      'anonymous';

    if (!prompt || prompt.trim().length < 5) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: 'Veuillez entrer une description plus détaillée.' })
      };
    }

    if (!process.env.FAL_KEY) {
      return {
        statusCode: 500,
        body: JSON.stringify({ error: 'Variable FAL_KEY non configurée sur Netlify.' })
      };
    }

    const entry = getQuota(userId);
    if (entry.count >= DAILY_FREE_LIMIT) {
      return {
        statusCode: 429,
        body: JSON.stringify({
          error: `Quota gratuit atteint (${DAILY_FREE_LIMIT} vidéos/jour).`
        })
      };
    }

    entry.count += 1;

    // Soumet la tâche à fal.ai et retourne immédiatement le request_id
    const { request_id } = await fal.queue.submit(FAL_VIDEO_MODEL, {
      input: {
        prompt,
        aspect_ratio: aspectRatio
      }
    });

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jobId: request_id,
        remaining: Math.max(0, DAILY_FREE_LIMIT - entry.count)
      })
    };
  } catch (err) {
    console.error('Erreur /api/generate:', err);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: err.message || 'Erreur lors de la soumission.' })
    };
  }
};
