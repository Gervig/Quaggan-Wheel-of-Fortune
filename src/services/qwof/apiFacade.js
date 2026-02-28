import { jwtDecode } from "jwt-decode";


const BASE_URL = "https://quagganwheeloffortune.dataduck.dk/api/";
const LOGIN_ENDPOINT = "auth/login";
const REGISTER_ENDPOINT = "auth/register";

function handleHttpErrors(res) {
  if (!res.ok) {
    return Promise.reject({ status: res.status, fullError: res.json() });
  }
  return res.json();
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

// --- QWOF API endpoints ---
const getAccount = () => {
  const options = makeOptions("GET", true);
  return fetch(BASE_URL + "/gw2/account", options).then(handleHttpErrors);
};
const getUser = (username) => {
  const options = makeOptions("GET", true);
  return fetch(BASE_URL + `/qwof/user/${username}`, options).then(handleHttpErrors);
};
const getGuild = (id) => {
  const options = makeOptions("GET", true);
  return fetch(BASE_URL + `/qwof/guild/${id}`, options).then(handleHttpErrors);
};
const getGuildMembers = (id) => {
  const options = makeOptions("GET", true);
  return fetch(BASE_URL + `/qwof/guild/${id}/members`, options).then(handleHttpErrors);
};
const getGuildStash = (id) => {
  const options = makeOptions("GET", true);
  return fetch(BASE_URL + `/qwof/guild/${id}/stash`, options).then(handleHttpErrors);
};
const setNickname = (username, nickname) => {
  const options = makeOptions("POST", true, { nickname });
  return fetch(BASE_URL + `/qwof/user/${username}/nickname`, options).then(handleHttpErrors);
};

const makeOptions = (method, addToken, body) => {
  var opts = {
    method: method,
    headers: {
      "Content-type": "application/json",
      Accept: "application/json",
    },
  };
  if (addToken && loggedIn()) {
    opts.headers["Authorization"] = `Bearer ${getToken()}`;
  }
  if (body) {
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
  getAccount,
  getUser,
  getGuild,
  getGuildMembers,
  getGuildStash,
  setNickname,
};

export default facade;
