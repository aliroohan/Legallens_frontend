import apiClient from './client';
import type { ApiResponse, CaseReport } from '../types';

export const reportsApi = {
  exportCase: async (caseId: string): Promise<{ reportId: string }> => {
    const res = await apiClient.post<ApiResponse<{ reportId: string }>>(`/cases/${caseId}/export`);
    return res.data.data as { reportId: string };
  },

  list: async (caseId: string): Promise<CaseReport[]> => {
    const res = await apiClient.get<ApiResponse<CaseReport[]>>(`/cases/${caseId}/reports`);
    return res.data.data ?? [];
  },

  download: async (caseId: string, reportId: string): Promise<void> => {
    try {
      const res = await apiClient.get(`/cases/${caseId}/reports/${reportId}/download`, { responseType: 'blob' });
      const blob = res.data as Blob;
      if (blob.type.includes('json')) {
        const parsed = JSON.parse(await blob.text()) as { error?: { message?: string } };
        throw new Error(parsed.error?.message || 'Could not download the report.');
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `legallens-${reportId}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      const data = (error as { response?: { data?: Blob } }).response?.data;
      if (data instanceof Blob) {
        try {
          const parsed = JSON.parse(await data.text()) as { error?: { message?: string } };
          throw new Error(parsed.error?.message || 'Could not download the report.');
        } catch (parseError) {
          if (parseError instanceof SyntaxError) {
            throw new Error('Could not download the report.');
          }
          throw parseError;
        }
      }
      if (error instanceof Error) throw error;
      throw new Error('Could not download the report.');
    }
  },
};
