const KEYS = ['thread', 'pencil', 'money', 'mic', 'steth', 'gavel'];

module.exports = async (req, res) => {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  res.setHeader('Cache-Control', 'no-store');
  if (!url || !token) return res.status(503).json({ error: 'database not connected' });

  const run = async (cmd) => {
    const r = await fetch(url, {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify(cmd),
    });
    const j = await r.json();
    if (j.error) throw new Error(j.error);
    return j.result;
  };

  try {
    if (req.method === 'POST') {
      let b = req.body;
      if (typeof b === 'string') b = JSON.parse(b);
      if (!b || !KEYS.includes(b.pick)) return res.status(400).json({ error: 'bad pick' });
      await run(['HINCRBY', 'doyun:votes', b.pick, b.action === 'remove' ? -1 : 1]);
    }
    const arr = (await run(['HGETALL', 'doyun:votes'])) || [];
    const counts = {};
    for (let i = 0; i < arr.length; i += 2) counts[arr[i]] = Number(arr[i + 1]);
    return res.status(200).json({ counts });
  } catch (e) {
    return res.status(500).json({ error: 'server error' });
  }
};
