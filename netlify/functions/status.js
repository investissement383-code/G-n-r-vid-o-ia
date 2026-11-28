const { fal } = require('@fal-ai/client');

const FAL_VIDEO_MODEL = process.env.FAL_VIDEO_MODEL || 'fal-ai/veo3.1/fast';

if (process.env.FAL_KEY) {
  fal.config({ credentials: process.env.FAL_KEY });
}

exports.handler = async (event) => {
  const jobId =
    event.queryStringParameters?.jobId ||
    event.path.split('/').pop();

  if (!jobId) {
    return {
      statusCode: 400,
      body: JSON.stringify({ error: 'Identifiant de tâche manquant.' })
    };
  }

  try {
    const status = await fal.queue.status(FAL_VIDEO_MODEL, {
      requestId: jobId,
      logs: false
    });

    if (status.status === 'IN_QUEUE') {
      return {
        statusCode: 200,
        body: JSON.stringify({ status: 'processing', progress: 25 })
      };
    }

    if (status.status === 'IN_PROGRESS') {
      return {
        statusCode: 200,
        body: JSON.stringify({ status: 'processing', progress: 65 })
      };
    }

    if (status.status === 'COMPLETED') {
      const result = await fal.queue.result(FAL_VIDEO_MODEL, {
        requestId: jobId
      });
      const videoUrl = result?.data?.video?.url || result?.data?.url;

      return {
        statusCode: 200,
        body: JSON.stringify({
          status: 'completed',
          progress: 100,
          videoUrl
        })
      };
    }

    return {
      statusCode: 200,
      body: JSON.stringify({
        status: 'failed',
        error: `Statut : ${status.status}`
      })
    };
  } catch (err) {
    console.error('Erreur /api/status:', err);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: err.message || 'Erreur de vérification.' })
    };
  }
};
