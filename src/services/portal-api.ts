import axios from "axios";
import { api } from "./api";

/**
 * Client for the device-authenticated /portal endpoints.
 * Kept separate from `api` so a portal 401 (e.g. a wrong PIN) never logs an admin out of the panel.
 */
export const portalApi = axios.create({
  baseURL: api.defaults.baseURL,
  headers: { "Content-Type": "application/json" },
  timeout: 15000,
});
