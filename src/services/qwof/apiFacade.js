import { jwtDecode } from "jwt-decode";


const BASE_URL = "https://quagganwheeloffortune.dataduck.dk/api/";
const LOGIN_ENDPOINT = "auth/login";
const REGISTER_ENDPOINT = "auth/register";

// Generic HTTP error handler used by all API calls
// - Reads body once as text to avoid stream reuse issues
// - If response is JSON and parseable, returns parsed JSON
// - Otherwise returns plain text (e.g. "API key saved")
async function handleHttpErrors(res) {
  const contentType = res.headers.get("content-type") || "";
  const text = await res.text();

  if (!res.ok) {
    return Promise.reject({ status: res.status, fullError: text });
  }

  if (!text) {
    return null;
  }

  if (contentType.includes("application/json")) {
    try {
      return JSON.parse(text);
    } catch (e) {
      // Fall back to raw text if body isn't valid JSON
      return text;
    }
  }

  return text;
}

const setToken = (token) => {
  localStorage.setItem("jwtToken", token);
};
const getToken = () => {
  return localStorage.getItem("jwtToken");
};
const loggedIn = () => {
  return getToken() != null;
};
const logout = () => {
  localStorage.removeItem("jwtToken");
};
const getUsername = () => {
  const token = getToken();
  if (!token) return null;
  try {
    const decoded = jwtDecode(token);
    return decoded.username || decoded.sub || decoded.name || null;
  } catch (e) {
    console.error("Failed to decode token", e);
    return null;
  }
};

const toNumericId = (value) => {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && /^\d+$/.test(value.trim())) {
    return Number(value.trim());
  }
  return null;
};

const extractUserId = (userLike) => {
  if (!userLike || typeof userLike !== "object") return null;

  const directCandidates = [
    userLike.id,
    userLike.userId,
    userLike.userID,
    userLike.userid,
    userLike.user_id,
    userLike.ID,
  ];

  for (const candidate of directCandidates) {
    const resolved = toNumericId(candidate);
    if (resolved !== null) return resolved;
  }

  if (userLike.user && typeof userLike.user === "object") {
    const nestedResolved = extractUserId(userLike.user);
    if (nestedResolved !== null) return nestedResolved;
  }

  if (userLike.data && typeof userLike.data === "object") {
    const nestedResolved = extractUserId(userLike.data);
    if (nestedResolved !== null) return nestedResolved;
  }

  return null;
};

const getLoggedInUserId = () => {
  const token = getToken();
  if (!token) return null;

  try {
    const decoded = jwtDecode(token);
    const claimCandidates = [
      decoded.id,
      decoded.userId,
      decoded.userID,
      decoded.userid,
      decoded.user_id,
      decoded.ID,
      decoded.sub,
    ];

    for (const candidate of claimCandidates) {
      const resolved = toNumericId(candidate);
      if (resolved !== null) return resolved;
    }
  } catch (e) {
    console.error("Failed to decode token user id", e);
  }

  return null;
};

// Extract roles/authorities from the JWT token in a flexible way
const getRoles = () => {
  const token = getToken();
  if (!token) return [];
  try {
    const decoded = jwtDecode(token);
    let roles = [];

    if (Array.isArray(decoded.roles)) {
      roles = roles.concat(decoded.roles);
    } else if (typeof decoded.roles === "string") {
      roles = roles.concat(decoded.roles.split(/[\s,]+/));
    }

    if (Array.isArray(decoded.authorities)) {
      decoded.authorities.forEach((a) => {
        if (typeof a === "string") {
          roles.push(a);
        } else if (a && typeof a.authority === "string") {
          roles.push(a.authority);
        }
      });
    }

    if (decoded.role && typeof decoded.role === "string") {
      roles.push(decoded.role);
    }

    const normalized = roles
      .filter(Boolean)
      .map((r) => String(r).toUpperCase());

    return [...new Set(normalized)];
  } catch (e) {
    console.error("Failed to decode token roles", e);
    return [];
  }
};

// Check if the current user has at least one of the required roles
const hasAnyRole = (requiredRoles = []) => {
  const roles = getRoles();
  if (!roles.length || !requiredRoles.length) return false;
  const wanted = requiredRoles.map((r) => String(r).toUpperCase());
  return roles.some((r) => wanted.includes(r));
};

const login = (username, password) => {
  const options = makeOptions("POST", false, { username, password });
  return fetch(BASE_URL + LOGIN_ENDPOINT, options)
    .then(handleHttpErrors)
    .then((res) => {
      setToken(res.token);
    });
};

const register = (username, password) => {
  const options = makeOptions("POST", false, { username, password });
  return fetch(BASE_URL + REGISTER_ENDPOINT, options)
    .then(handleHttpErrors)
    .then((res) => {
      setToken(res.token);
    });
};

// --- GW2 API key management ---
// Backend will determine the user from the JWT token, so we don't send username
const setApiKey = async (apiKey) => {
  const options = makeOptions("POST", true, { apiKey });
  return fetch(BASE_URL + "auth/setapikey", options).then(handleHttpErrors);
};

const deleteApiKey = async () => {
  const options = makeOptions("DELETE", true);
  return fetch(BASE_URL + "auth/deleteapikey", options).then(handleHttpErrors);
};

// --- QWOF API endpoints ---
const getAccount = () => {
  const options = makeOptions("GET", true);
  return fetch(BASE_URL + "gw2/account", options).then(handleHttpErrors);
};
const getUser = (username) => {
  const options = makeOptions("GET", true);
  return fetch(BASE_URL + `qwof/user/${username}`, options)
    .then(handleHttpErrors)
    .catch((err) => {
      // If the user profile does not exist yet, treat it as "no profile" instead of a hard error
      if (err && err.status === 404) {
        return null;
      }
      throw err;
    });
};
const getGuild = (id) => {
  const options = makeOptions("GET", true);
  return fetch(BASE_URL + `qwof/guild/${id}`, options).then(handleHttpErrors);
};
const getGuildMembers = (id) => {
  const options = makeOptions("GET", true);
  return fetch(BASE_URL + `qwof/guild/${id}/members`, options).then(handleHttpErrors);
};
const isMemberOfGuild = (id, username) => {
  const options = makeOptions("GET", true);
  return fetch(BASE_URL + `qwof/guild/${id}/ismember/${username}`, options).then(handleHttpErrors);
};
const getGuildStash = (id) => {
  const options = makeOptions("GET", true);
  return fetch(BASE_URL + `qwof/guild/${id}/stash`, options).then(handleHttpErrors);
};
const getGuildStashTab = (id, tabId) => {
  const options = makeOptions("GET", true);
  return fetch(BASE_URL + `qwof/guild/${id}/stash/${tabId}`, options).then(handleHttpErrors);
};
const setNickname = (username, nickname) => {
  const options = makeOptions("POST", true, { nickname });
  return fetch(BASE_URL + `qwof/user/${username}/nickname`, options).then(handleHttpErrors);
};

const postGame = (game) => {
  const options = makeOptions("POST", true, game);
  return fetch(BASE_URL + "qwof/game", options).then(handleHttpErrors);
};

const getGames = () => {
  const options = makeOptions("GET", false);
  return fetch(BASE_URL + "qwof/game", options).then(handleHttpErrors);
};

const updateGame = (id, game) => {
  const options = makeOptions("PUT", true, game);
  return fetch(BASE_URL + `qwof/game/${id}`, options).then(handleHttpErrors);
};

const deleteGame = (id) => {
  const options = makeOptions("DELETE", true);
  return fetch(BASE_URL + `qwof/game/${id}`, options).then(handleHttpErrors);
};

const getItems = () => {
  const options = makeOptions("GET", false);
  return fetch(BASE_URL + "qwof/item", options).then(handleHttpErrors);
};

const searchGw2Items = (search) => {
  const options = makeOptions("POST", true);
  return fetch(BASE_URL + `gw2/item/${encodeURIComponent(search)}`, options).then(handleHttpErrors);
};

// --- Admin: GW2 guild sync endpoints ---
const syncGuild = (id) => {
  const options = makeOptions("POST", true);
  return fetch(BASE_URL + `gw2/guild/${id}/sync`, options).then(handleHttpErrors);
};

const syncGuildMembers = (id) => {
  const options = makeOptions("POST", true);
  return fetch(BASE_URL + `gw2/guild/${id}/members/sync`, options).then(handleHttpErrors);
};

const syncGuildStash = (id) => {
  const options = makeOptions("POST", true);
  return fetch(BASE_URL + `gw2/guild/${id}/stash/sync`, options).then(handleHttpErrors);
};

const makeOptions = (method, addToken, body) => {
  var opts = {
    method: method,
    headers: {
      Accept: "application/json",
    },
  };
  if (addToken && loggedIn()) {
    opts.headers["Authorization"] = `Bearer ${getToken()}`;
  }
  if (body !== undefined) {
    opts.headers["Content-type"] = "application/json";
    opts.body = JSON.stringify(body);
  }
  return opts;
};

const facade = {
  makeOptions,
  setToken,
  getToken,
  loggedIn,
  login,
  register,
  logout,
  getUsername,
  extractUserId,
  getLoggedInUserId,
  getRoles,
  hasAnyRole,
  setApiKey,
  deleteApiKey,
  getAccount,
  getUser,
  getGuild,
  getGuildMembers,
  isMemberOfGuild,
  getGuildStash,
  getGuildStashTab,
  setNickname,
  postGame,
  getGames,
  updateGame,
  deleteGame,
  getItems,
  searchGw2Items,
  syncGuild,
  syncGuildMembers,
  syncGuildStash,
};

export default facade;
