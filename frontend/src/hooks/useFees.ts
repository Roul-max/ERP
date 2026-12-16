import { useState, useEffect, useCallback } from 'react';
import client from '../api/client';

interface FeeQuery {
  page?: number;
  limit?: number;
  status?: string;
}

interface FeeListResponse {
  fees: any[];
  total: number;
  page: number;
  pages: number;
}

export const useFees = (query: FeeQuery) => {
  const [data, setData] = useState<FeeListResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const fetch = useCallback(async () => {
    setLoading(true);
    try {
      const params = { ...query };
      if (params.status === 'All') delete params.status;
      const res = await client.get('/finance/all', { params });
      setData(res.data);
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [JSON.stringify(query)]);

  useEffect(() => { fetch(); }, [fetch]);

  return { data, loading, refetch: fetch };
};
