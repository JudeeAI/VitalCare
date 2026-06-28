import api from "./api";

export const patientService = {
  async getAll(params = {}) {
    const { data } = await api.get("/patients", { params });
    return data.data;
  },
  async getById(id) {
    const { data } = await api.get(`/patients/${id}`);
    return data.data.patient;
  },
  async create(payload) {
    const { data } = await api.post("/patients", payload);
    return data.data.patient;
  },
  async update(id, payload) {
    const { data } = await api.put(`/patients/${id}`, payload);
    return data.data.patient;
  },
  async remove(id) {
    await api.delete(`/patients/${id}`);
  },
};
