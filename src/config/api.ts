// API Configuration
// Change this to your deployed backend URL when ready
export const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000";

export const API_ENDPOINTS = {
  // Auth
  register: `${API_BASE_URL}/api/auth/register`,
  login: `${API_BASE_URL}/api/auth/login`,
  me: `${API_BASE_URL}/api/auth/me`,
  googleAuth: `${API_BASE_URL}/api/auth/google`,
  // Home
  homeSummary: `${API_BASE_URL}/api/home/summary`,

  // Files
  files: `${API_BASE_URL}/api/files`,
  fileRecords: (fileId: string) =>
    `${API_BASE_URL}/api/files/${fileId}/records`,
  saveRecords: (fileId: string) =>
    `${API_BASE_URL}/api/files/${fileId}/records/save`,
  exportFile: (fileId: string) => `${API_BASE_URL}/api/files/${fileId}/export`,

  // Upload
  upload: `${API_BASE_URL}/upload`,

  // Stats
  stats: `${API_BASE_URL}/api/stats`,
  insights: `${API_BASE_URL}/api/stats/insights`,

  // Outbound
  sendToPartner: (fileId: string) =>
    `${API_BASE_URL}/api/outbound/${fileId}/send`,
};
