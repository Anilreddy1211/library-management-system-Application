import { useState, useEffect, useCallback } from 'react';
import { issueService } from '../services/issueService';

export const useMyIssues = (initialParams = {}) => {
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [pagination, setPagination] = useState({ page: 0, totalPages: 0, totalElements: 0 });
  const [params, setParams] = useState({ page: 0, size: 10, ...initialParams });

  const fetchIssues = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await issueService.getMyIssues(params);
      const data = res.data.data;
      setIssues(data.content);
      setPagination({ page: data.page, totalPages: data.totalPages, totalElements: data.totalElements });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch issues');
    } finally {
      setLoading(false);
    }
  }, [params]);

  useEffect(() => { fetchIssues(); }, [fetchIssues]);

  return { issues, loading, error, pagination, params, setParams, refetch: fetchIssues };
};
