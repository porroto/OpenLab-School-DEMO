import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API = `${BACKEND_URL}/api`;

export const api = axios.create({ baseURL: API, withCredentials: true });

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
export const getFamilyOverview = (sid) =>
  api.get(`/family/overview/${sid}`).then((r) => r.data);
export const listFamilyRequests = (params) =>
  api.get("/family/requests", { params }).then((r) => r.data);
export const createFamilyRequest = (payload) =>
  api.post("/family/requests", payload).then((r) => r.data);
export const respondFamilyRequest = (id, payload) =>
  api.post(`/family/requests/${id}/respond`, payload).then((r) => r.data);
export const getFamilyResponseTypes = () =>
  api.get("/family/response-types").then((r) => r.data);
export const aiDraftResponse = (id, payload) =>
  api.post(`/family/requests/${id}/ai-draft`, payload).then((r) => r.data);
export const updateConsent = (sid, share_consent) =>
  api.patch(`/students/${sid}/consent`, { share_consent }).then((r) => r.data);
export const getPublicBadge = (id) =>
  api.get(`/public/badges/${id}`).then((r) => r.data);
export const getAdminAudit = () =>
  api.get("/admin/audit").then((r) => r.data);
export const authSession = (session_id) =>
  api.post("/auth/session", { session_id }).then((r) => r.data);
export const authMe = () => api.get("/auth/me").then((r) => r.data);
export const authLogout = () => api.post("/auth/logout").then((r) => r.data);
