import { useState, useEffect, useCallback } from 'react';
import client from '../api/client';

interface StudentQuery {
  page?: number;
  limit?: number;
  name?: string;
  department?: string;
  batch?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

interface StudentListResponse {
  students: any[];
  total: number;
  page: number;
  pages: number;
}

export const useStudents = (query: StudentQuery, debounceMs = 300) => {
  const [data, setData] = useState<StudentListResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const fetch = useCallback(async () => {
    setLoading(true);
    try {
      const res = await client.get('/students', { params: query });
      setData(res.data);
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [JSON.stringify(query)]);

  useEffect(() => {
    const t = setTimeout(fetch, debounceMs);
    return () => clearTimeout(t);
  }, [fetch, debounceMs]);

  return { data, loading, refetch: fetch };
};
