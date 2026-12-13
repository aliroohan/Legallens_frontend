import apiClient from './client';
import type { ApiResponse, CaseReport } from '../types';

export const reportsApi = {
  /** Pass `fileId` to report on that one image; omit it for the whole case. */
  exportCase: async (caseId: string, fileId?: string): Promise<{ reportId: string }> => {
    const res = await apiClient.post<ApiResponse<{ reportId: string }>>(`/cases/${caseId}/export`, fileId ? { fileId } : {});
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
        // The server sends errors as JSON, but a blob request delivers them as a Blob.
        let message = 'Could not download the report.';
        try {
          const parsed = JSON.parse(await data.text()) as { error?: { message?: string } };
          message = parsed.error?.message || message;
        } catch {
          // Not JSON: keep the generic message.
        }
        throw new Error(message, { cause: error });
      }
      if (error instanceof Error) throw error;
      throw new Error('Could not download the report.', { cause: error });
    }
  },
};
