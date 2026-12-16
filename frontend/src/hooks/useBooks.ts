import { useState, useEffect, useCallback } from 'react';
import client from '../api/client';

interface BookQuery {
  page?: number;
  limit?: number;
  q?: string;
}

interface BookListResponse {
  books: any[];
  total: number;
  page: number;
  pages: number;
}

export const useBooks = (query: BookQuery) => {
  const [data, setData] = useState<BookListResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const fetch = useCallback(async () => {
    setLoading(true);
    try {
      const res = await client.get('/library', { params: query });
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
