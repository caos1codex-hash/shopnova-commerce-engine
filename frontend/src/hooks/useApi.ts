"use client";

import { useState, useCallback } from "react";
import api from "@/lib/api";

interface UseApiState<T> {
  data: T | null;
  loading: boolean;
  error: any;
}

export function useApi<T = any>() {
  const [state, setState] = useState<UseApiState<T>>({
    data: null, loading: false, error: null,
  });

  const get = useCallback(async (url: string, params?: any) => {
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const res = await api.get(url, { params });
      const data = res as unknown as T;
      setState({ data, loading: false, error: null });
      return data;
    } catch (error: any) {
      setState({ data: null, loading: false, error });
      throw error;
    }
  }, []);

  const post = useCallback(async (url: string, body?: any) => {
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const res = await api.post(url, body);
      const data = res as unknown as T;
      setState({ data, loading: false, error: null });
      return data;
    } catch (error: any) {
      setState({ data: null, loading: false, error });
      throw error;
    }
  }, []);

  const put = useCallback(async (url: string, body?: any) => {
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const res = await api.put(url, body);
      const data = res as unknown as T;
      setState({ data, loading: false, error: null });
      return data;
    } catch (error: any) {
      setState({ data: null, loading: false, error });
      throw error;
    }
  }, []);

  return { ...state, get, post, put };
}