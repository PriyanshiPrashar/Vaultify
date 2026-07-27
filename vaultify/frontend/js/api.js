/* Vaultify — API wrapper
   Talks to the Spring Boot backend at API.BASE_URL.
   MOCK_MODE simulates responses locally so the frontend can be demoed
   and reviewed on its own before the backend is deployed/running.
   Set MOCK_MODE = false once the backend is up. */

const API = (() => {
  const BASE_URL = "http://localhost:8081/api";
  const TOKEN_KEY = "vaultify_token";
  const USER_KEY = "vaultify_user";
  const MOCK_MODE = false;

  function getToken() { return localStorage.getItem(TOKEN_KEY); }
  function setToken(t) { localStorage.setItem(TOKEN_KEY, t); }
  function clearToken() { localStorage.removeItem(TOKEN_KEY); }

  function getUser() {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  }
  function setUser(u) { localStorage.setItem(USER_KEY, JSON.stringify(u)); }

  async function request(path, { method = "GET", body, auth = true } = {}) {
    const headers = { "Content-Type": "application/json" };
    if (auth && getToken()) headers["Authorization"] = `Bearer ${getToken()}`;

    const res = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });

    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.message || `Request failed (${res.status})`);
    return json;
  }

  /* --- mock helpers (in-memory + localStorage backed, no server needed) --- */
  const mockDelay = (ms = 500) => new Promise((r) => setTimeout(r, ms));

  function mockDb() {
    const raw = localStorage.getItem("vaultify_mock_db");
    if (raw) return JSON.parse(raw);
    const seed = { users: {}, otps: {} };
    localStorage.setItem("vaultify_mock_db", JSON.stringify(seed));
    return seed;
  }
  function saveMockDb(db) { localStorage.setItem("vaultify_mock_db", JSON.stringify(db)); }

  const Auth = {
    async signup({ fullName, email, password }) {
      if (MOCK_MODE) {
        await mockDelay();
        const db = mockDb();
        if (db.users[email]) throw new Error("An account with this email already exists.");
        const otp = "" + Math.floor(100000 + Math.random() * 900000);
        db.users[email] = { fullName, email, password, verified: false, createdAt: new Date().toISOString() };
        db.otps[email] = otp;
        saveMockDb(db);
        console.info(`%c[Vaultify mock] OTP for ${email}: ${otp}`, "color:#3b5bdb;font-weight:bold");
        return { success: true, message: "OTP sent", data: { email } };
      }
      return request("/auth/signup", { method: "POST", body: { fullName, email, password }, auth: false });
    },

    async resendOtp(email) {
      if (MOCK_MODE) {
        await mockDelay(400);
        const db = mockDb();
        const otp = "" + Math.floor(100000 + Math.random() * 900000);
        db.otps[email] = otp;
        saveMockDb(db);
        console.info(`%c[Vaultify mock] Resent OTP for ${email}: ${otp}`, "color:#3b5bdb;font-weight:bold");
        return { success: true };
      }
      return request("/auth/resend-otp", { method: "POST", body: { email }, auth: false });
    },

    async verifyOtp(email, code) {
      if (MOCK_MODE) {
        await mockDelay(500);
        const db = mockDb();
        if (db.otps[email] !== code) throw new Error("Incorrect or expired code.");
        db.users[email].verified = true;
        saveMockDb(db);
        return { success: true };
      }
      return request("/auth/verify-otp", { method: "POST", body: { email, code }, auth: false });
    },

    async login({ email, password }) {
      if (MOCK_MODE) {
        await mockDelay(600);
        const db = mockDb();
        const user = db.users[email];
        if (!user || user.password !== password) throw new Error("Invalid email or password.");
        if (!user.verified) throw new Error("Please verify your email before logging in.");
        const token = btoa(`${email}:${Date.now()}`);
        setToken(token);
        setUser({ fullName: user.fullName, email: user.email, role: email.includes("admin") ? "ROLE_ADMIN" : "ROLE_USER" });
        return { success: true, data: { token } };
      }
      const res = await request("/auth/login", { method: "POST", body: { email, password }, auth: false });
      setToken(res.data.token);
      setUser(res.data.user);
      return res;
    },

    logout() {
      clearToken();
      localStorage.removeItem(USER_KEY);
    },
  };

  return { request, Auth, getToken, setToken, clearToken, getUser, setUser, MOCK_MODE };
})();
