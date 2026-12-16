import { useState, useEffect } from 'react';
import client from '../api/client';

export const useAnalytics = (rangeDays = 30) => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    client
      .get('/analytics/overview', { params: { rangeDays }, ui: { silent: true } } as any)
      .then((res) => { if (active) setData(res.data); })
      .catch(() => { if (active) setData(null); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [rangeDays]);

  return { data, loading };
};
