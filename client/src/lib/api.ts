import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

export const api = axios.create({
  baseURL: API_BASE,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('uh_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function getApiError(err: any, fallback = 'Something went wrong. Please try again.') {
  return err?.response?.data?.error || err?.message || fallback;
}

export async function uploadImageFile(file: File): Promise<string> {
  const form = new FormData();
  form.append('image', file);
  const { data } = await api.post('/upload', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data.url;
}

export function resolveImg(url?: string, fallback = 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=600&q=80') {
  if (!url) return fallback;
  return url;
}

export function formatINR(amount: number) {
  return `₹${Number(amount || 0).toLocaleString('en-IN')}`;
}

export function formatRole(role?: string) {
  if (!role) return 'Member';
  const map: Record<string, string> = {
    farmer: 'Farmer',
    customer: 'Customer',
    equipment_owner: 'Equipment Owner',
    gardener: 'Community Gardener',
    admin: 'Administrator',
  };
  return map[role] || role;
}
