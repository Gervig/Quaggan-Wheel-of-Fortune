// QWOF Backend API Service
// Handles all interactions with the Quaggan Wheel of Fortune backend API
// See docs/QWOF_README.md for endpoint details

const API_BASE = '/api'; // Adjust if your backend runs on a different base URL

// Helper: fetch wrapper with error handling
async function apiFetch(endpoint, { method = 'GET', body, token } = {}) {
  const headers = {
    'Content-Type': 'application/json',
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(API_BASE + endpoint, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(`HTTP ${res.status}: ${res.statusText} - ${errorText}`);
  }
  if (res.status === 204) return null;
  return await res.json();
}

// --- AUTH ---
export async function healthcheck() {
  return apiFetch('/auth/healthcheck');
}
export async function registerUser(data) {
  return apiFetch('/auth/register', { method: 'POST', body: data });
}
export async function loginUser(data) {
  return apiFetch('/auth/login', { method: 'POST', body: data });
}
export async function setApiKey(data) {
  return apiFetch('/auth/setapikey', { method: 'POST', body: data });
}
export async function deleteApiKey(data) {
  return apiFetch('/auth/deleteapikey', { method: 'DELETE', body: data });
}
export async function securedDemo(token) {
  return apiFetch('/secured/demo', { token });
}

// --- GW2 ---
export async function getAccount(token) {
  return apiFetch('/gw2/account', { token });
}
export async function getItem(id) {
  return apiFetch(`/gw2/item/${id}`);
}
export async function syncGuild(id) {
  return apiFetch(`/gw2/guild/${id}/sync`, { method: 'POST' });
}
export async function syncGuildMembers(id, token) {
  return apiFetch(`/gw2/guild/${id}/members/sync`, { method: 'POST', token });
}
export async function syncGuildStash(id, token) {
  return apiFetch(`/gw2/guild/${id}/stash/sync`, { method: 'POST', token });
}
export async function getCharacters(token) {
  return apiFetch('/gw2/characters', { token });
}

// --- QWOF ---
export async function getUser(username) {
  return apiFetch(`/qwof/user/${username}`);
}
export async function setNickname(username, nickname, token) {
  return apiFetch(`/qwof/user/${username}/nickname`, { method: 'POST', body: { nickname }, token });
}
export async function getGuild(id) {
  return apiFetch(`/qwof/guild/${id}`);
}
export async function getGuildStash(id, token) {
  return apiFetch(`/qwof/guild/${id}/stash`, { token });
}
export async function getGuildStashTab(id, tabId, token) {
  return apiFetch(`/qwof/guild/${id}/stash/${tabId}`, { token });
}
export async function getGuildMembers(id, token) {
  return apiFetch(`/qwof/guild/${id}/members`, { token });
}

// You can add more helpers or DTO mapping as needed for your frontend
