/**
 * Vercel Serverless Function Proxy for Google Apps Script Web App.
 * Keeps GAS_WEBAPP_URL and GAS_API_TOKEN strictly server-side.
 */

export default async function handler(req: any, res: any) {
  const gasUrl = process.env.GAS_WEBAPP_URL?.trim();
  const gasToken = process.env.GAS_API_TOKEN?.trim();

  if (!gasUrl) {
    return res.status(503).json({
      ok: false,
      source: 'vercel-proxy',
      timestamp: new Date().toISOString(),
      error:
        'GAS_WEBAPP_URL is not configured in Vercel Environment Variables. Deploy gas/Code.gs as a Google Apps Script Web App and set GAS_WEBAPP_URL.',
    });
  }

  const action = String(req.query?.action ?? req.body?.action ?? '').trim();
  if (!action) {
    return res.status(400).json({ ok: false, error: 'Missing required action parameter.' });
  }

  try {
    const target = new URL(gasUrl);
    target.searchParams.set('action', action);

    if (req.query && typeof req.query === 'object') {
      for (const [key, val] of Object.entries(req.query)) {
        if (key !== 'action' && typeof val === 'string' && val.length > 0) {
          target.searchParams.set(key, val);
        }
      }
    }

    if (gasToken) {
      target.searchParams.set('token', gasToken);
    }

    const isPost = req.method === 'POST';
    const upstream = await fetch(target.toString(), {
      method: isPost ? 'POST' : 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
      body: isPost
        ? JSON.stringify({
            ...(req.body ?? {}),
            action,
            token: gasToken,
          })
        : undefined,
      redirect: 'follow',
    });

    const data = await upstream.json();
    return res.status(upstream.ok ? 200 : 502).json({
      ...data,
      source: 'google-apps-script',
    });
  } catch (error) {
    return res.status(502).json({
      ok: false,
      source: 'vercel-proxy',
      timestamp: new Date().toISOString(),
      error: error instanceof Error ? error.message : 'Failed to reach Google Apps Script Web App.',
    });
  }
}
