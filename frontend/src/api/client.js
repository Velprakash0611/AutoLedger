import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '',
  headers: {
    'Content-Type': 'application/json',
  },
});

export const fetchPublicConfig = () => api.get('/api/config').then((r) => r.data);
export const fetchHealth = () => api.get('/api/health').then((r) => r.data);

export const fetchVehicles = () => api.get('/api/vehicles').then((r) => r.data);
export const fetchVehicle = (id) => api.get(`/api/vehicles/${id}`).then((r) => r.data);
export const createVehicle = (payload) => api.post('/api/vehicles', payload).then((r) => r.data);
export const updateVehicle = (id, payload) => api.put(`/api/vehicles/${id}`, payload).then((r) => r.data);
export const deleteVehicle = (id) => api.delete(`/api/vehicles/${id}`);
export const fetchVehicleSummary = (id) => api.get(`/api/vehicles/${id}/summary`).then((r) => r.data);

export const fetchFuelEntries = (vehicleId, order = 'desc') =>
  api.get(`/api/vehicles/${vehicleId}/fuel`, { params: { order } }).then((r) => r.data);
export const createFuelEntry = (vehicleId, payload) =>
  api.post(`/api/vehicles/${vehicleId}/fuel`, payload).then((r) => r.data);
export const exportFuelCsvUrl = (vehicleId) => {
  const base = import.meta.env.VITE_API_BASE_URL || '';
  return `${base}/api/vehicles/${vehicleId}/fuel/export`;
};
export const updateFuelEntry = (entryId, payload) =>
  api.put(`/api/fuel/${entryId}`, payload).then((r) => r.data);
export const deleteFuelEntry = (entryId) => api.delete(`/api/fuel/${entryId}`);

export const fetchServices = (vehicleId, category) =>
  api
    .get(`/api/vehicles/${vehicleId}/services`, {
      params: category && category !== 'All' ? { category } : {},
    })
    .then((r) => r.data);
export const createService = (vehicleId, payload) =>
  api.post(`/api/vehicles/${vehicleId}/services`, payload).then((r) => r.data);
export const updateService = (entryId, payload) =>
  api.put(`/api/services/${entryId}`, payload).then((r) => r.data);
export const deleteService = (entryId) => api.delete(`/api/services/${entryId}`);

export const fetchChallans = (vehicleId, params = {}) =>
  api.get(`/api/vehicles/${vehicleId}/challans`, { params }).then((r) => r.data);
export const createChallan = (vehicleId, payload) =>
  api.post(`/api/vehicles/${vehicleId}/challans`, payload).then((r) => r.data);
export const updateChallan = (entryId, payload) =>
  api.put(`/api/challans/${entryId}`, payload).then((r) => r.data);
export const deleteChallan = (entryId) => api.delete(`/api/challans/${entryId}`);

export default api;
