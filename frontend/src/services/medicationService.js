import api from "./api";

export const medicationService = {
  async getAll(params = {}) {
    const { data } = await api.get("/medications", { params });
    return data.data.medications;
  },

  async getByPatient(patientId) {
    const { data } = await api.get(`/medications/patient/${patientId}`);
    return data.data; // { medications, doseLogs, missedCount, graceMinutes }
  },

  async getById(id) {
    const { data } = await api.get(`/medications/${id}`);
    return data.data; // { medication, doses }
  },

  async create(payload) {
    const { data } = await api.post("/medications", payload);
    return data.data.medication;
  },

  async update(id, payload) {
    const { data } = await api.put(`/medications/${id}`, payload);
    return data.data.medication;
  },

  async remove(id) {
    await api.delete(`/medications/${id}`);
  },

  async logDose(medicationId, payload) {
    const { data } = await api.post(`/medications/${medicationId}/doses`, payload);
    return data.data.dose;
  },

  async getDoses(medicationId, params = {}) {
    const { data } = await api.get(`/medications/${medicationId}/doses`, { params });
    return data.data.doses;
  },

  async checkMissed() {
    const { data } = await api.post("/medications/check-missed");
    return data.data;
  },
};
