import { useEffect, useState, useRef, useCallback } from 'react';
import { request } from '@/api';

export function useLoad(path) {
  const [data, setData] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const res = await request(path);
      setData(Array.isArray(res) ? res : res?.items || []);
      setError('');
    } catch (e) {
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
  const [notice, setNotice] = useState(null);
  const timerRef = useRef(null);

  const clear = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setNotice(null);
  }, []);

  const show = useCallback((msg, type = 'success') => {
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
