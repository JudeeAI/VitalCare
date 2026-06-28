import api from "./api";

export const alertService = {
  async getAll(params = {}) {
    const { data } = await api.get("/alerts", { params });
    return data.data.alerts;
  },
  async update(id, payload) {
    const { data } = await api.put(`/alerts/${id}`, payload);
    return data.data.alert;
  },
  async remove(id) {
    await api.delete(`/alerts/${id}`);
  },
};
