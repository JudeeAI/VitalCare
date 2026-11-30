import api from "./api";

export const authService = {
  async login(email, password) {
    const { data } = await api.post("/auth/login", { email, password });
    return data.data;
  },
  async register(payload) {
    const { data } = await api.post("/auth/register", payload);
    return data.data;
  },
  async logout() {
    await api.post("/auth/logout");
  },
  async getProfile() {
    const { data } = await api.get("/auth/profile");
    return data.data.user;
  },
  async requestPasswordReset(email) {
    const { data } = await api.post("/auth/reset-password", { email });
    return data;
  },
  async resetPassword(token, password) {
    const { data } = await api.put(`/auth/reset-password/${encodeURIComponent(token)}`, {
      password,
    });
    return data;
  },
};
