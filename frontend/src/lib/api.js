import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API = `${BACKEND_URL}/api`;

export const api = axios.create({ baseURL: API });

export const getStudents = () => api.get("/students").then((r) => r.data);
export const getStudent = (id) => api.get(`/students/${id}`).then((r) => r.data);
export const getTemplates = () => api.get("/badge-templates").then((r) => r.data);
export const getEvidence = (sid, tid) =>
  api.get(`/evidence/${sid}/${tid}`).then((r) => r.data);
export const getBadges = (studentId) =>
  api
    .get("/badges", { params: studentId ? { student_id: studentId } : {} })
    .then((r) => r.data);
export const issueBadge = (payload) =>
  api.post("/badges/issue", payload).then((r) => r.data);
export const getAdminStats = () =>
  api.get("/admin/stats").then((r) => r.data);
