import { config } from 'dotenv';
import axios from 'axios';

config();

const BASE_URL = process.env.BASE_URL || 'https://api.bigandbroz.com';

const apiClient = axios.create({
    baseURL: BASE_URL,
    headers: { 'Content-Type': 'application/json' },
    timeout: 20000,
});

/** Turns API errors (incl. zod validation lists) into a readable message. */
function toError(error) {
    if (error.response) {
        const data = error.response.data || {};
        const details = Array.isArray(data.errors)
            ? data.errors.map((e) => `${e.field.replace(/^(body|params|query)\./, '')}: ${e.message}`).join('; ')
            : '';
        return new Error(
            `${data.message || error.message} (HTTP ${error.response.status})${details ? ` — ${details}` : ''}`
        );
    }
    return error;
}

async function call(method, url, { params, data } = {}) {
    try {
        const response = await apiClient.request({ method, url, params, data });
        return response.data;
    } catch (error) {
        throw toError(error);
    }
}

const clean = (obj) =>
    Object.fromEntries(Object.entries(obj).filter(([, value]) => value !== undefined && value !== null && value !== ''));

// Affiliates
export const listAffiliates = (query) => call('get', '/api/affiliates', { params: clean(query) });
export const getAffiliate = (id) => call('get', `/api/affiliates/${id}`).then((r) => r.data);
export const createAffiliate = (body) => call('post', '/api/affiliates', { data: clean(body) }).then((r) => r.data);
export const updateAffiliate = (id, body) =>
    call('put', `/api/affiliates/${id}`, { data: clean(body) }).then((r) => r.data);

// Commissions
export const listCommissions = (query) => call('get', '/api/affiliates/commissions', { params: clean(query) });
export const updateCommissionStatus = (id, body) =>
    call('put', `/api/affiliates/commissions/${id}/status`, { data: clean(body) }).then((r) => r.data);
export const approveEligibleCommissions = (body) =>
    call('post', '/api/affiliates/commissions/approve-eligible', { data: clean(body) });

// Payouts
export const createPayout = (affiliateId, body) =>
    call('post', `/api/affiliates/${affiliateId}/payouts`, { data: clean(body) }).then((r) => r.data);
export const listPayouts = (query) => call('get', '/api/affiliates/payouts', { params: clean(query) });
export const updatePayoutStatus = (id, body) =>
    call('put', `/api/affiliates/payouts/${id}/status`, { data: clean(body) }).then((r) => r.data);
