import api from "./api";

export const vitalService = {
  async getAll(params = {}) {
    const { data } = await api.get("/vitals", { params });
    return data.data; // { vitals, pagination }
  },
  async getByPatient(patientId) {
    const { data } = await api.get(`/vitals/${patientId}`);
    return data.data.vitals;
  },
  async create(payload) {
    const { data } = await api.post("/vitals", payload);
    return data.data; // { vital, alerts, ews, clinicalInsight }
  },
  async update(id, payload) {
    const { data } = await api.put(`/vitals/${id}`, payload);
    return data.data.vital;
  },
  async remove(id) {
    await api.delete(`/vitals/${id}`);
  },
};
