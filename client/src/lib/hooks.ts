import { useEffect, useState, useRef, useCallback } from 'react';
import { request } from '@/api';
import type { Notice } from '@/types';

export function useLoad<T = any>(path: string) {
  const [data, setData] = useState<T[]>([]);
  const [error, setError] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const res = await request<any>(path);
      setData(Array.isArray(res) ? res : res?.items || []);
      setError('');
    } catch (e: any) {
      setError(e.message || 'Failed to load data');
      setData([]);
    } finally {
      setLoading(false);
    }
  }, [path]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { data, setData, error, loading, reload };
}

export function useNotice() {
  const [notice, setNotice] = useState<Notice | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clear = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setNotice(null);
  }, []);

  const show = useCallback((msg: string, type: 'success' | 'error' | 'info' = 'success') => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    setNotice({ message: msg, type });
    timerRef.current = setTimeout(() => {
      setNotice(null);
      timerRef.current = null;
    }, 4000);
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  return { notice, show, clear };
}
