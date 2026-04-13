import api from "./axios";

export const getItems = (queryString = "") =>
  api.get(`/items${queryString ? `?${queryString}` : ""}`);
export const getItem  = (id)   => api.get(`/items/${id}`);
export const getStats = ()     => api.get("/items/stats");
export const createItem = (data)     => api.post("/items", data);
export const updateItem = (id, data) => api.put(`/items/${id}`, data);
export const deleteItem = (id)       => api.delete(`/items/${id}`);
