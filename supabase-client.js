// ============================================================================
// IELTS LISTENING & SPEAKING PART 1 — SHARED SUPABASE CLOUD CLIENT & UTILITIES
// Uses IELTS Listening's Supabase project (plqpsxcvdwhtclokwafy) and student accounts!
// ============================================================================

(function () {
  const CLASS_LIST = ["IELTS Basic"];
  const LEGACY_CLASS_MAP = {
    "onb204": "IELTS Basic",
    "cb221": "IELTS Basic"
  };
  const AUDIO_BUCKET = "speaking-recordings";
  const RELEASE_DELAY_HOURS = 6;
  const LIVE_LISTENING_CHANNEL = "ielts-listening-live-v1";

  const EXERCISES_CATALOG = [
    { id: "ex-01", num: "01", sectionGroup: "section1", track: "53.MP3", ieltsPart: "IELTS Part 1", questionType: "Note Completion", title: "Ex 01 - Health problems (53.MP3)", shortTitle: "Health problems" },
    { id: "ex-02", num: "02", sectionGroup: "section1", track: "54.MP3", ieltsPart: "IELTS Part 1", questionType: "Note Completion", title: "Ex 02 - In a camera shop (54.MP3)", shortTitle: "In a camera shop" },
    { id: "ex-03", num: "03", sectionGroup: "section1", track: "55.MP3", ieltsPart: "IELTS Part 1", questionType: "Table / Matching", title: "Ex 03 - In the restaurant (55.MP3)", shortTitle: "In the restaurant" },
    { id: "ex-04", num: "04", sectionGroup: "section1", track: "56.MP3", ieltsPart: "IELTS Part 1", questionType: "Form Completion", title: "Ex 04 - At the reception desk in a hotel (56.MP3)", shortTitle: "At the reception desk" },
    { id: "ex-05", num: "05", sectionGroup: "section1", track: "57.MP3", ieltsPart: "IELTS Part 2", questionType: "Sentence Completion", title: "Ex 05 - Christmas (57.MP3)", shortTitle: "Christmas" },
    { id: "ex-06", num: "06", sectionGroup: "section1", track: "58.MP3", ieltsPart: "IELTS Part 1/3", questionType: "Summary Completion", title: "Ex 06 - Trip to Stonehenge (58.MP3)", shortTitle: "Trip to Stonehenge" },
    { id: "ex-07", num: "07", sectionGroup: "section1", track: "59.MP3", ieltsPart: "IELTS Part 3", questionType: "Summary Completion", title: "Ex 07 - Marriage (59.MP3)", shortTitle: "Marriage" },
    { id: "ex-08", num: "08", sectionGroup: "section1", track: "60.MP3", ieltsPart: "IELTS Part 2", questionType: "Map Labelling", title: "Ex 08 - University campus (60.MP3)", shortTitle: "University campus" },
    { id: "ex-09", num: "09", sectionGroup: "section2", track: "61.MP3", ieltsPart: "IELTS Part 3/4", questionType: "Summary Completion", title: "Ex 09 - Music in New Orleans (61.MP3)", shortTitle: "Music in New Orleans" },
    { id: "ex-10", num: "10", sectionGroup: "section2", track: "62.MP3", ieltsPart: "IELTS Part 1", questionType: "Table Completion", title: "Ex 10 - Talking to a landlady (62.MP3)", shortTitle: "Talking to a landlady" },
    { id: "ex-11", num: "11", sectionGroup: "section2", track: "63.MP3", ieltsPart: "IELTS Part 2/4", questionType: "Pick from a List & Summary", title: "Ex 11 - The news (63.MP3)", shortTitle: "The news" },
    { id: "ex-12", num: "12", sectionGroup: "section2", track: "64.MP3", ieltsPart: "IELTS Part 2", questionType: "Multiple Choice & Note Completion", title: "Ex 12 - Some interesting places to go (64.MP3)", shortTitle: "Some interesting places" },
    { id: "ex-13", num: "13", sectionGroup: "section2", track: "65.MP3", ieltsPart: "IELTS Part 2", questionType: "Note & Table Completion", title: "Ex 13 - Trip to Belfast (65.MP3)", shortTitle: "Trip to Belfast" },
    { id: "ex-14", num: "14", sectionGroup: "section2", track: "66.MP3", ieltsPart: "IELTS Part 2/4", questionType: "Note, Table & Sentence Completion", title: "Ex 14 - TV and radio (66.MP3)", shortTitle: "TV and radio" },
    { id: "ex-15", num: "15", sectionGroup: "section2", track: "67.MP3", ieltsPart: "IELTS Part 2/4", questionType: "Table Completion & True/False", title: "Ex 15 - Sports (67.MP3)", shortTitle: "Sports" }
  ];

  let cachedClient = null;

  function getClient() {
    if (cachedClient) return cachedClient;
    const cfg = window.SUPABASE_CONFIG || {};
    const url = String(cfg.url || "").trim().replace(/\/+$/, "");
    const anonKey = String(cfg.anonKey || "").trim();
    if (!url || !anonKey || !window.supabase || typeof window.supabase.createClient !== "function") {
      return null;
    }
    cachedClient = window.supabase.createClient(url, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    });
    return cachedClient;
  }

  function getRedirectUrl() {
    return window.location.origin + window.location.pathname;
  }

  function extractOAuthErrorFromUrl() {
    try {
      const searchParams = new URLSearchParams(window.location.search || "");
      const hashStr = String(window.location.hash || "").replace(/^#/, "");
      const hashParams = new URLSearchParams(hashStr);
      const errCode = searchParams.get("error") || hashParams.get("error") || "";
      const errDesc =
        searchParams.get("error_description") ||
        hashParams.get("error_description") ||
        "";
      if (errCode || errDesc) {
        return (errDesc || errCode).replace(/\+/g, " ");
      }
    } catch (e) {}
    return "";
  }

  function hasAuthCallbackParams() {
    const search = String(window.location.search || "");
    const hash = String(window.location.hash || "");
    return (
      search.includes("code=") ||
      hash.includes("access_token=") ||
      hash.includes("refresh_token=")
    );
  }

  async function signInWithGoogle() {
    const client = getClient();
    if (!client) return { error: new Error("Chưa cấu hình Supabase.") };
    return client.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: getRedirectUrl(),
        queryParams: { prompt: "select_account" }
      }
    });
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatDuration(sec) {
    const total = Math.max(0, Math.floor(sec || 0));
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  }

  function formatDateTime(isoOrText) {
    if (!isoOrText) return "";
    const d = new Date(isoOrText);
    if (isNaN(d.getTime())) return String(isoOrText);
    const pad = n => (n < 10 ? "0" + n : "" + n);
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function formatRemainingTime(isoReleaseAt) {
    if (!isoReleaseAt) return "";
    const targetMs = new Date(isoReleaseAt).getTime();
    if (isNaN(targetMs)) return "";
    const diffMs = targetMs - Date.now();
    if (diffMs <= 0) return "";
    const totalMins = Math.ceil(diffMs / 60000);
    const hours = Math.floor(totalMins / 60);
    const mins = totalMins % 60;
    if (hours > 0 && mins > 0) return `${hours} giờ ${mins} phút`;
    if (hours > 0) return `${hours} giờ`;
    return `${Math.max(1, mins)} phút`;
  }

  function normalizeClassName(rawClass) {
    const trimmed = String(rawClass || "").trim();
    if (!trimmed) return "";
    const lowered = trimmed.toLowerCase();
    const found = CLASS_LIST.find(c => c.toLowerCase() === lowered);
    if (found) return found;
    if (LEGACY_CLASS_MAP[lowered]) return LEGACY_CLASS_MAP[lowered];
    return "";
  }

  function parseFullNameAndClass(rawFullName) {
    const raw = String(rawFullName || "").trim();
    const match = raw.match(/^\[([^\]]+)\]\s*(.*)$/);
    if (match) {
      const candidateClass = normalizeClassName(match[1]);
      if (candidateClass) {
        return {
          className: candidateClass,
          fullName: match[2].trim()
        };
      }
    }
    return {
      className: "",
      fullName: raw
    };
  }

  function formatStoredFullName(fullName, className) {
    const cleanName = String(fullName || "").trim();
    const upperClass = normalizeClassName(className);
    return upperClass
      ? `[${upperClass}] ${cleanName}`
      : cleanName;
  }

  function getInitials(name) {
    const parts = String(name || "")
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (parts.length === 0) return "HV";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function renderGoogleIconSvg(size) {
    const s = size || 18;
    return `
      <svg width="${s}" height="${s}" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
      </svg>
    `;
  }

  function estimateIeltsBand(correct, total) {
    if (!total || total <= 0) return "—";
    const pct = (correct / total) * 100;
    if (pct >= 95) return "Band 9.0";
    if (pct >= 88) return "Band 8.5";
    if (pct >= 80) return "Band 8.0";
    if (pct >= 72) return "Band 7.5";
    if (pct >= 65) return "Band 7.0";
    if (pct >= 58) return "Band 6.5";
    if (pct >= 50) return "Band 6.0";
    if (pct >= 42) return "Band 5.5";
    if (pct >= 34) return "Band 5.0";
    if (pct >= 25) return "Band 4.5";
    return "Band 4.0";
  }

  function getBandColorClass(pct) {
    if (pct >= 80) return "band-high";
    if (pct >= 60) return "band-mid";
    return "band-low";
  }

  function renderResultsBreakdownHtml(resultsArr) {
    const list = Array.isArray(resultsArr) ? resultsArr : [];
    if (list.length === 0) return "";
    return `
      <div class="ai-corr-table-wrap">
        <table class="ai-corr-table">
          <thead>
            <tr>
              <th style="width:64px;">Câu</th>
              <th style="width:36%;">Câu trả lời của học viên</th>
              <th style="width:36%;">Đáp án chuẩn (Answer Key)</th>
              <th style="width:96px;">Kết quả</th>
            </tr>
          </thead>
          <tbody>
            ${list
              .map(
                item => `
                <tr>
                  <td class="ai-col-num">${escapeHtml(item.label || item.id)}</td>
                  <td>
                    <span class="${item.isCorrect ? "il-ans-ok" : "il-ans-bad"}">
                      ${escapeHtml(item.userAnswer || "(Bỏ trống)")}
                    </span>
                  </td>
                  <td style="font-weight:700;color:#166534;">${escapeHtml(item.expected || "")}</td>
                  <td>
                    <span class="il-res-pill ${item.isCorrect ? "ok" : "bad"}">
                      ${item.isCorrect ? "✓ Đúng" : "✗ Sai"}
                    </span>
                  </td>
                </tr>
              `
              )
              .join("")}
          </tbody>
        </table>
      </div>
    `;
  }

  // ==========================================================================
  // SPEAKING PART 1 — STORAGE, PAGINATED FETCH & AI GRADING UTILITIES
  // ==========================================================================
  const SIGNED_URL_TTL_SEC = 7200;
  const SIGNED_URL_CACHE_MS = 90 * 60 * 1000;
  const SIGNED_URL_MAX_ENTRIES = 1000;
  const UPLOAD_TIMEOUT_MS = 30000;
  const signedUrlCache = new Map();
  const inFlightSignedUrls = new Map();
  let refreshSessionInFlight = null;

  function pickAudioExtension(mimeType) {
    const m = String(mimeType || "").toLowerCase();
    if (m.includes("mp4") || m.includes("m4a")) return "mp4";
    if (m.includes("ogg")) return "ogg";
    if (m.includes("wav")) return "wav";
    return "webm";
  }

  function isTransientClientError(err) {
    if (!err) return false;
    const status = Number(err.statusCode || err.status || 0);
    if (status === 408 || status === 429 || status >= 500) return true;
    const msg = String(err.message || err || "").toLowerCase();
    return /timeout|network|fetch|connection|econnreset|abort|temporarily|rate/i.test(msg);
  }

  function promiseWithTimeout(promise, timeoutMs, label) {
    let timer = null;
    return Promise.race([
      promise,
      new Promise((_, reject) => {
        timer = setTimeout(() => {
          const err = new Error(`${label || "Request"} timeout (${Math.round(timeoutMs / 1000)}s)`);
          err.name = "TimeoutError";
          err.status = 408;
          reject(err);
        }, timeoutMs);
      })
    ]).finally(() => {
      if (timer) clearTimeout(timer);
    });
  }

  async function fetchAllRows(buildQueryFn, pageSize) {
    const size = Math.max(100, Math.min(1000, Number(pageSize) || 1000));
    const maxPages = 50;
    const allRows = [];
    for (let page = 0; page < maxPages; page++) {
      const from = page * size;
      const to = from + size - 1;
      let res = null;
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          res = await buildQueryFn().range(from, to);
          if (!res.error || attempt === 1 || !isTransientClientError(res.error)) {
            break;
          }
        } catch (err) {
          res = { data: null, error: err };
          if (attempt === 1 || !isTransientClientError(err)) break;
        }
        await new Promise(r => setTimeout(r, 500));
      }
      const { data, error } = res || { data: null, error: new Error("Query failed") };
      if (error) {
        return { data: allRows, error };
      }
      const chunk = Array.isArray(data) ? data : [];
      for (let i = 0; i < chunk.length; i++) {
        allRows.push(chunk[i]);
      }
      if (chunk.length < size) break;
    }
    return { data: allRows, error: null };
  }

  async function refreshSessionDeduplicated(client) {
    if (refreshSessionInFlight) return refreshSessionInFlight;
    refreshSessionInFlight = (async () => {
      try {
        const { data: refData } = await client.auth.refreshSession();
        return refData && refData.session && refData.session.access_token ? refData.session.access_token : "";
      } catch (_e) {
        return "";
      } finally {
        refreshSessionInFlight = null;
      }
    })();
    return refreshSessionInFlight;
  }

  async function getValidAccessToken(client, forceRefresh) {
    if (!client) return "";
    try {
      if (forceRefresh) {
        const refreshed = await refreshSessionDeduplicated(client);
        if (refreshed) return refreshed;
      }
      const { data: sessionData } = await client.auth.getSession();
      const session = sessionData && sessionData.session ? sessionData.session : null;
      if (!session || !session.access_token) return "";
      const expSec = Number(session.expires_at || 0);
      if (expSec > 0 && expSec * 1000 - Date.now() < 60000) {
        const refreshed = await refreshSessionDeduplicated(client);
        if (refreshed) return refreshed;
      }
      return session.access_token;
    } catch (_e) {
      return "";
    }
  }

  async function fetchWithTimeout(url, init, timeoutMs) {
    const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer =
      controller && timeoutMs > 0
        ? setTimeout(() => {
            try { controller.abort(); } catch (_e) {}
          }, timeoutMs)
        : null;
    try {
      return await fetch(url, controller ? { ...init, signal: controller.signal } : init);
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  async function uploadRecording(userId, questionId, takeId, blob) {
    const client = getClient();
    if (!client || !blob) return { path: "", error: null };
    const rawMime = String(blob.type || "audio/webm");
    const cleanMimeType = rawMime.split(";")[0].trim() || "audio/webm";
    const path = `${userId}/${questionId}/${takeId}.${pickAudioExtension(cleanMimeType)}`;
    const maxAttempts = 3;
    const baseDelays = [500, 1500];
    let lastError = null;
    let refreshedAuth = false;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        const { error } = await promiseWithTimeout(
          client.storage.from(AUDIO_BUCKET).upload(path, blob, {
            contentType: cleanMimeType,
            upsert: true
          }),
          UPLOAD_TIMEOUT_MS,
          "Audio upload"
        );
        if (!error) return { path, error: null };
        lastError = error;
        const statusCode = Number(error.statusCode || error.status || 0);
        if (statusCode === 401 && !refreshedAuth) {
          refreshedAuth = true;
          await getValidAccessToken(client, true);
          continue;
        }
        if (statusCode >= 400 && statusCode < 500 && statusCode !== 408 && statusCode !== 429) {
          break;
        }
      } catch (err) {
        lastError = err;
      }
      if (attempt < maxAttempts - 1) {
        const jitter = Math.floor(Math.random() * 350);
        await new Promise(r => setTimeout(r, (baseDelays[attempt] || 1500) + jitter));
      }
    }
    return { path: "", error: lastError };
  }

  async function deleteRecording(audioPath) {
    const client = getClient();
    if (!client || !audioPath) return;
    signedUrlCache.delete(audioPath);
    try {
      await client.storage.from(AUDIO_BUCKET).remove([audioPath]);
    } catch (e) {}
  }

  async function deleteRecordings(audioPaths) {
    const client = getClient();
    if (!client || !Array.isArray(audioPaths)) return;
    const unique = Array.from(new Set(audioPaths.filter(Boolean)));
    unique.forEach(p => signedUrlCache.delete(p));
    const BATCH = 100;
    for (let i = 0; i < unique.length; i += BATCH) {
      try {
        await client.storage.from(AUDIO_BUCKET).remove(unique.slice(i, i + BATCH));
      } catch (e) {}
    }
  }

  function invalidateSignedAudioUrl(audioPath) {
    if (audioPath) signedUrlCache.delete(audioPath);
  }

  function clearSignedAudioUrlCache() {
    signedUrlCache.clear();
  }

  function pruneSignedUrlCache(nowMs) {
    if (signedUrlCache.size > 300) {
      for (const [k, v] of signedUrlCache.entries()) {
        if (!v || v.expiresAt <= nowMs) signedUrlCache.delete(k);
      }
    }
    while (signedUrlCache.size > SIGNED_URL_MAX_ENTRIES) {
      const oldestKey = signedUrlCache.keys().next().value;
      if (oldestKey === undefined) break;
      signedUrlCache.delete(oldestKey);
    }
  }

  async function getSignedAudioUrls(paths) {
    const client = getClient();
    const map = {};
    if (!client || !Array.isArray(paths)) return map;
    const uniquePaths = Array.from(new Set(paths.filter(Boolean)));
    if (uniquePaths.length === 0) return map;

    const nowMs = Date.now();
    pruneSignedUrlCache(nowMs);

    const pendingJoin = [];
    const missingPaths = [];
    for (let i = 0; i < uniquePaths.length; i++) {
      const p = uniquePaths[i];
      const cached = signedUrlCache.get(p);
      if (cached && cached.expiresAt > nowMs) {
        map[p] = cached.url;
      } else {
        signedUrlCache.delete(p);
        const inflight = inFlightSignedUrls.get(p);
        if (inflight) {
          pendingJoin.push(inflight.then(u => { if (u) map[p] = u; }));
        } else {
          missingPaths.push(p);
        }
      }
    }

    if (missingPaths.length > 0) {
      const BATCH = 50;
      const batches = [];
      for (let i = 0; i < missingPaths.length; i += BATCH) {
        batches.push(missingPaths.slice(i, i + BATCH));
      }

      const resolvers = {};
      missingPaths.forEach(p => {
        let resolveFn = null;
        const prom = new Promise(resolve => { resolveFn = resolve; });
        resolvers[p] = resolveFn;
        inFlightSignedUrls.set(p, prom);
      });

      let nextIdx = 0;
      const workers = Array.from({ length: Math.min(3, batches.length) }, async () => {
        while (nextIdx < batches.length) {
          const chunk = batches[nextIdx++];
          const resolvedChunk = {};
          try {
            const { data, error } = await client.storage
              .from(AUDIO_BUCKET)
              .createSignedUrls(chunk, SIGNED_URL_TTL_SEC);
            if (!error && Array.isArray(data)) {
              const expAt = Date.now() + SIGNED_URL_CACHE_MS;
              data.forEach(item => {
                if (item && item.path && item.signedUrl) {
                  map[item.path] = item.signedUrl;
                  resolvedChunk[item.path] = item.signedUrl;
                  signedUrlCache.set(item.path, { url: item.signedUrl, expiresAt: expAt });
                }
              });
            }
          } catch (e) {}
          chunk.forEach(p => {
            inFlightSignedUrls.delete(p);
            if (resolvers[p]) {
              resolvers[p](resolvedChunk[p] || "");
              delete resolvers[p];
            }
          });
        }
      });
      await Promise.all(workers);
      pruneSignedUrlCache(Date.now());
    }

    if (pendingJoin.length > 0) await Promise.all(pendingJoin);
    return map;
  }

  async function invokeEdgeFunction(payload, timeoutMs, fallbackErrMsg) {
    const client = getClient();
    const cfg = window.SUPABASE_CONFIG || {};
    const baseUrl = String(cfg.url || "").trim().replace(/\/+$/, "");
    const anonKey = String(cfg.anonKey || "").trim();
    if (!client || !baseUrl || !anonKey) {
      return { ok: false, httpStatus: 0, error: "Chưa kết nối Supabase." };
    }
    const endpoint = `${baseUrl}/functions/v1/grade-speaking`;

    for (let authTry = 0; authTry < 2; authTry++) {
      try {
        const accessToken = await getValidAccessToken(client, authTry > 0);
        if (!accessToken) {
          return { ok: false, httpStatus: 401, error: "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại." };
        }
        const res = await fetchWithTimeout(
          endpoint,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "apikey": anonKey,
              "Authorization": `Bearer ${accessToken}`
            },
            body: JSON.stringify(payload)
          },
          timeoutMs
        );
        if (res.status === 401 && authTry === 0) continue;

        const rawText = await res.text().catch(() => "");
        let parsed = null;
        try { parsed = rawText ? JSON.parse(rawText) : null; } catch (e) {}

        if (!res.ok || !parsed || parsed.ok !== true) {
          const detail =
            (parsed && (parsed.error || parsed.message || parsed.msg)) ||
            (rawText ? rawText.slice(0, 220) : `HTTP ${res.status}`);
          return { ok: false, httpStatus: res.status, error: `[HTTP ${res.status}] ${detail}` };
        }
        return parsed;
      } catch (err) {
        if (err && err.name === "AbortError") {
          return { ok: false, httpStatus: 0, isTimeout: true, error: "Kết nối tới hệ thống chấm bài bị quá thời gian chờ." };
        }
        const rawMsg = err && err.message ? String(err.message) : "";
        const isFetchBlocked = /failed to fetch|load failed|networkerror|fetch failed/i.test(rawMsg);
        if (isFetchBlocked) {
          return {
            ok: false,
            httpStatus: 0,
            isTimeout: false,
            error:
              "Không gọi được Edge Function grade-speaking (Failed to fetch). Thường do chưa Deploy function 'grade-speaking' trên Supabase Dashboard, chưa tắt 'Verify JWT', hoặc mất mạng."
          };
        }
        return { ok: false, httpStatus: 0, isTimeout: false, error: rawMsg || fallbackErrMsg };
      }
    }
    return { ok: false, httpStatus: 401, error: "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại." };
  }

  function stripHtmlToPlain(raw) {
    return String(raw || "")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function getSpeakingReferenceSample(questionId, topicId) {
    const topics = Array.isArray(window.SPEAKING_TOPICS) ? window.SPEAKING_TOPICS : [];
    if (topics.length === 0 || (!questionId && !topicId)) return null;
    let matchedTopic = null;
    let matchedQuestion = null;

    for (let i = 0; i < topics.length; i++) {
      const t = topics[i];
      if (!t) continue;
      if (topicId && t.id === topicId) matchedTopic = t;
      const qs = Array.isArray(t.questions) ? t.questions : [];
      if (questionId) {
        for (let j = 0; j < qs.length; j++) {
          if (qs[j] && qs[j].id === questionId) {
            matchedTopic = t;
            matchedQuestion = qs[j];
            break;
          }
        }
      }
      if (matchedQuestion) break;
    }

    if (!matchedTopic) return null;
    const b1 = (matchedQuestion && matchedQuestion.levels && matchedQuestion.levels.b1) || {};
    const b2 = (matchedQuestion && matchedQuestion.levels && matchedQuestion.levels.b2) || {};
    const b1Model = stripHtmlToPlain(b1.modelAnswer);
    const b2Model = stripHtmlToPlain(b2.modelAnswer);
    const b1Vocab = Array.isArray(b1.vocab) ? b1.vocab.map(v => stripHtmlToPlain(v && v.word)).filter(Boolean) : [];
    const b2Vocab = Array.isArray(b2.vocab) ? b2.vocab.map(v => stripHtmlToPlain(v && v.word)).filter(Boolean) : [];
    const ownSet = new Set([...b1Vocab, ...b2Vocab].map(w => w.toLowerCase()));
    const topicVocab = [];
    const seenTopic = new Set();

    (matchedTopic.questions || []).forEach(q => {
      if (!q || !q.levels) return;
      [q.levels.b2, q.levels.b1].forEach(lv => {
        if (!lv || !Array.isArray(lv.vocab)) return;
        lv.vocab.forEach(v => {
          const w = stripHtmlToPlain(v && v.word);
          const low = w.toLowerCase();
          if (w && !ownSet.has(low) && !seenTopic.has(low)) {
            seenTopic.add(low);
            topicVocab.push(w);
          }
        });
      });
    });

    if (!b1Model && !b2Model && b1Vocab.length === 0 && b2Vocab.length === 0 && topicVocab.length === 0) {
      return null;
    }
    return {
      b1_model: b1Model,
      b2_model: b2Model,
      b1_vocab: b1Vocab.slice(0, 10),
      b2_vocab: b2Vocab.slice(0, 10),
      topic_vocab: topicVocab.slice(0, 12)
    };
  }

  async function invokeGradeSpeaking(attemptId, options) {
    if (!attemptId) return { ok: false, error: "Chưa kết nối Supabase." };
    const opts = options || {};
    const refSample = opts.referenceSample || getSpeakingReferenceSample(opts.questionId, opts.topicId);
    const payload = {
      attempt_id: attemptId,
      prompt_text: opts.promptText || "",
      topic_title: opts.topicTitle || "",
      target_level: opts.targetLevel || "B1",
      force_teacher: Boolean(opts.forceTeacher),
      release_now: Boolean(opts.releaseNow)
    };
    if (refSample) payload.reference_sample = refSample;
    return invokeEdgeFunction(payload, 130000, "Lỗi kết nối hệ thống chấm bài.");
  }

  async function invokeProcessSpeakingQueue(batchSize) {
    return invokeEdgeFunction(
      { mode: "process_queue", batch_size: batchSize || 6 },
      135000,
      "Lỗi chạy hàng đợi chấm bài."
    );
  }

  function isUpgradeOnlyCategory(cat) {
    const lower = String(cat || "").toLowerCase();
    return lower.includes("nâng cấp") || lower.includes("upgrade");
  }

  function getSpeakingCategoryBadgeClass(cat) {
    const lower = String(cat || "").toLowerCase();
    if (lower.includes("vietlish") || lower.includes("việt")) return "cat-vietlish";
    if (lower.includes("nâng cấp") || lower.includes("upgrade")) return "cat-upgrade";
    if (lower.includes("từ vựng") || lower.includes("tự nhiên") || lower.includes("vocab")) return "cat-vocab";
    return "cat-grammar";
  }

  function buildInlineHighlightedTranscript(originalText, corrections) {
    const text = String(originalText || "").trim();
    const list = Array.isArray(corrections) ? corrections : [];
    if (!text) {
      return `<span style="color:#71717A;font-style:italic;">(Không nhận diện được lời nói tiếng Anh rõ ràng trong file ghi âm)</span>`;
    }
    if (list.length === 0) return `“${escapeHtml(text)}”`;

    const normChar = s =>
      String(s || "")
        .replace(/[\u2018\u2019\u02BC`]/g, "'")
        .replace(/[\u201C\u201D]/g, '"')
        .replace(/[\u2013\u2014]/g, "-");

    const normText = normChar(text);
    const lowerNormText = normText.toLowerCase();
    const occupied = [];
    const matches = [];
    const overlaps = (start, end) => occupied.some(r => start < r.end && end > r.start);

    list.forEach((c, idx) => {
      const rawOrig = String(c.original || "")
        .trim()
        .replace(/^["“”'‘’]+|["“”'‘’]+$/g, "")
        .replace(/^\.{2,3}\s*|\s*\.{2,3}$/g, "")
        .replace(/\s+/g, " ")
        .trim();
      const needle = normChar(rawOrig);
      if (!needle) return;
      const num = c.id || idx + 1;
      let matchedPos = -1;
      let matchedLen = needle.length;
      const escapedNeedle = needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/ /g, "\\s+");
      const startWord = /^\w/.test(needle) ? "\\b" : "";
      const endWord = /\w$/.test(needle) ? "\\b" : "";

      if (startWord || endWord) {
        try {
          const wordRe = new RegExp(`${startWord}${escapedNeedle}${endWord}`, "gi");
          let wm;
          while ((wm = wordRe.exec(normText)) !== null) {
            const endPos = wm.index + wm[0].length;
            if (!overlaps(wm.index, endPos)) {
              matchedPos = wm.index;
              matchedLen = wm[0].length;
              break;
            }
          }
        } catch (_e) {}
      }

      if (matchedPos === -1) {
        let searchFrom = 0;
        while (searchFrom < normText.length) {
          let pos = normText.indexOf(needle, searchFrom);
          if (pos === -1) pos = lowerNormText.indexOf(needle.toLowerCase(), searchFrom);
          if (pos === -1) break;
          const endPos = pos + needle.length;
          if (!overlaps(pos, endPos)) {
            matchedPos = pos;
            matchedLen = needle.length;
            break;
          }
          searchFrom = pos + 1;
        }
      }

      if (matchedPos === -1) {
        const tokens = needle.split(/[^a-zA-Z0-9']+/).map(t => t.trim()).filter(Boolean);
        if (tokens.length >= 2) {
          try {
            const tokenPattern = tokens.map(t => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("[\\s,;:.!?\\-\"'()]+");
            const fuzzyRe = new RegExp(`\\b${tokenPattern}\\b`, "gi");
            let fm;
            while ((fm = fuzzyRe.exec(normText)) !== null) {
              const endPos = fm.index + fm[0].length;
              if (!overlaps(fm.index, endPos)) {
                matchedPos = fm.index;
                matchedLen = fm[0].length;
                break;
              }
            }
          } catch (_e) {}
        }
      }

      if (matchedPos !== -1) {
        const endPos = matchedPos + matchedLen;
        occupied.push({ start: matchedPos, end: endPos });
        matches.push({
          start: matchedPos,
          end: endPos,
          num,
          original: text.slice(matchedPos, endPos),
          corrected: String(c.corrected || ""),
          explanation: String(c.explanation_vi || ""),
          isUpgrade: isUpgradeOnlyCategory(c.category)
        });
      }
    });

    if (matches.length === 0) return `“${escapeHtml(text)}”`;
    matches.sort((a, b) => a.start - b.start);

    let out = "“";
    let cursor = 0;
    matches.forEach(m => {
      if (m.start > cursor) out += escapeHtml(text.slice(cursor, m.start));
      if (m.isUpgrade) {
        out += `<span class="ai-inline-fix ai-inline-upgrade" title="${escapeHtml(`#${m.num} (Gợi ý nâng cấp — câu gốc đã đúng): ${m.explanation}`)}"><span style="background:#EFF6FF;border-bottom:1.5px dashed #3B82F6;color:#1E3A8A;padding:1px 3px;border-radius:3px;">${escapeHtml(m.original)}</span><ins class="ai-ins" style="margin-left:4px;">↗ ${escapeHtml(m.corrected)}</ins><sup class="ai-sup">[${m.num}]</sup></span>`;
      } else {
        out += `<span class="ai-inline-fix" title="${escapeHtml(`#${m.num}: ${m.explanation}`)}"><del class="ai-del">${escapeHtml(m.original)}</del><ins class="ai-ins">${escapeHtml(m.corrected)}</ins><sup class="ai-sup">[${m.num}]</sup></span>`;
      }
      cursor = m.end;
    });
    if (cursor < text.length) out += escapeHtml(text.slice(cursor));
    out += "”";
    return out;
  }

  function renderSpeakerMiniBtn(textToSpeak, label) {
    const clean = String(textToSpeak || "").trim();
    if (!clean) return "";
    return `
      <button
        type="button"
        class="ai-listen-inline-btn"
        data-speak-word="${escapeHtml(clean)}"
        title="Bấm để nghe phát âm mẫu"
      >
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>
        <span>${escapeHtml(label || "Nghe")}</span>
      </button>
    `;
  }

  function roundIeltsBand(score) {
    const n = Number(score);
    if (!Number.isFinite(n)) return null;
    const clamped = Math.max(0, Math.min(9, n));
    return Math.round(clamped * 2) / 2;
  }

  function formatIeltsBand(score) {
    const r = roundIeltsBand(score);
    if (r === null) return "";
    return `Band ${r.toFixed(1)}`;
  }

  function extractIeltsBandNumber(text) {
    const m = String(text || "").match(/band\s*([0-9](?:[.,][05])?)/i);
    if (!m) return null;
    const n = Number(m[1].replace(",", "."));
    return Number.isFinite(n) && n >= 0 && n <= 9 ? roundIeltsBand(n) : null;
  }

  function stripLegacyVstepScores(text) {
    return String(text || "")
      .replace(/[·\-–—]?\s*\(?\s*\d+([.,]\d+)?\s*\/\s*10\s*\)?/gi, "")
      .replace(/\s{2,}/g, " ")
      .trim();
  }

  function formatCleanBandLabel(rawBand, rawAssess, rawScore) {
    const fromRawBand = extractIeltsBandNumber(rawBand);
    if (fromRawBand !== null) return `Band ${fromRawBand.toFixed(1)}`;

    if (rawScore !== null && rawScore !== undefined && rawScore !== "") {
      const n = Number(rawScore);
      if (Number.isFinite(n) && n >= 0 && n <= 9) {
        return formatIeltsBand(n);
      }
    }

    const fromAssess = extractIeltsBandNumber(rawAssess);
    if (fromAssess !== null) return `Band ${fromAssess.toFixed(1)}`;

    // Fallback for any legacy VSTEP labels
    const cleaned = stripLegacyVstepScores(rawBand);
    const combined = `${cleaned} ${rawAssess || ""}`.toLowerCase();
    if (/xấp xỉ\s*c1|gần\s*(đạt\s*)?(mức\s*)?c1/.test(combined)) return "Xấp xỉ C1";
    if (/đạt\s*(mức\s*)?c1|\bc1\b/.test(combined)) return "Đạt C1";
    if (/xấp xỉ\s*b2|gần\s*(đạt\s*)?(mức\s*)?b2|b1\+/.test(combined)) return "Xấp xỉ B2";
    if (/đạt\s*(mức\s*)?b2|\bb2\b/.test(combined)) return "Đạt B2";
    if (/chưa\s*đạt\s*(mức\s*)?b1|dưới\s*b1|\ba1\b|\ba2\b/.test(combined)) return "Chưa đạt B1";
    if (/xấp xỉ\s*b1|gần\s*(đạt\s*)?(mức\s*)?b1/.test(combined)) return "Xấp xỉ B1";
    if (/đạt\s*(mức\s*)?b1|\bb1\b/.test(combined)) return "Đạt B1";
    return cleaned || "";
  }

  function isCorrectionOnlyClass(_className) {
    return false;
  }

  function getBandToneClass(bandLabel) {
    const ieltsNum = extractIeltsBandNumber(bandLabel);
    if (ieltsNum !== null) {
      if (ieltsNum >= 7.5) return "band-achieved band-c1";
      if (ieltsNum >= 6.5) return "band-achieved band-b2";
      if (ieltsNum >= 5.5) return "band-achieved band-b1";
      if (ieltsNum >= 4.5) return "band-approx";
      return "band-below";
    }
    const lower = String(bandLabel || "").toLowerCase();
    if (lower.includes("chưa đạt")) return "band-below";
    if (lower.includes("xấp xỉ")) return "band-approx";
    if (lower.includes("c1")) return "band-achieved band-c1";
    if (lower.includes("b2")) return "band-achieved band-b2";
    return "band-achieved band-b1";
  }

  function renderSpeakingReviewHtml(originalTranscript, reviewJson, meta) {
    if (!reviewJson || typeof reviewJson !== "object") return "";
    const info = meta || {};
    const isTeacherView = Boolean(info.isTeacherView);
    const hideBandAndScore =
      Boolean(info.hideBandAndScore) ||
      isCorrectionOnlyClass(info.studentClass) ||
      Boolean(reviewJson.correction_only);
    const targetLevel = String(info.targetLevel || "B1").toUpperCase();
    const transcriptSource = String(reviewJson.transcript_source || "").trim();
    const audioFallbackReason = String(reviewJson.audio_fallback_reason || "").trim();
    const spokenText = String(
      typeof reviewJson.recognized_transcript === "string"
        ? reviewJson.recognized_transcript
        : originalTranscript || ""
    ).trim();
    const pronFixes = Array.isArray(reviewJson.pronunciation_fixes) ? reviewJson.pronunciation_fixes : [];
    const corrections = Array.isArray(reviewJson.language_corrections)
      ? reviewJson.language_corrections
      : Array.isArray(reviewJson.corrections)
        ? reviewJson.corrections
        : [];
    const ideaExpansions = Array.isArray(reviewJson.idea_expansions)
      ? reviewJson.idea_expansions
      : Array.isArray(reviewJson.idea_additions)
        ? reviewJson.idea_additions
        : [];
    const criteria = reviewJson.criteria || {};
    const criterionScores =
      !hideBandAndScore && reviewJson.criterion_scores && typeof reviewJson.criterion_scores === "object"
        ? reviewJson.criterion_scores
        : null;
    const naturalVersion = String(reviewJson.natural_spoken_version || reviewJson.revised_version || "").trim();

    const isIeltsSchema = Boolean(
      reviewJson.scoring_system === "ielts_speaking_v1" ||
        criteria.fluency_coherence ||
        criteria.lexical_resource ||
        criteria.grammatical_range_accuracy ||
        (criterionScores &&
          (criterionScores.fluency_coherence !== undefined ||
            criterionScores.lexical_resource !== undefined ||
            criterionScores.grammatical_range_accuracy !== undefined)) ||
        reviewJson.overall_band !== undefined ||
        extractIeltsBandNumber(reviewJson.estimated_band) !== null
    );

    const rawScoreVal =
      reviewJson.overall_band !== undefined && reviewJson.overall_band !== null && reviewJson.overall_band !== ""
        ? reviewJson.overall_band
        : reviewJson.internal_score;

    const cleanBand = hideBandAndScore
      ? ""
      : formatCleanBandLabel(reviewJson.estimated_band, reviewJson.level_assessment, rawScoreVal);

    const rawAssessClean = hideBandAndScore
      ? ""
      : isIeltsSchema
        ? String(reviewJson.level_assessment || "").trim()
        : stripLegacyVstepScores(reviewJson.level_assessment);
    const cleanOverallComment = isIeltsSchema
      ? String(reviewJson.overall_comment || "").trim()
      : stripLegacyVstepScores(reviewJson.overall_comment);
    const cleanNextTip = isIeltsSchema
      ? String(reviewJson.next_level_tip || "").trim()
      : stripLegacyVstepScores(reviewJson.next_level_tip);
    const showAssessNote =
      !hideBandAndScore &&
      rawAssessClean &&
      rawAssessClean.toLowerCase() !== cleanBand.toLowerCase() &&
      rawAssessClean.length > cleanBand.length + 4;

    const suggestedLabel = hideBandAndScore
      ? ""
      : String(reviewJson.suggested_band || reviewJson.suggested_level || "").trim();

    const criteriaItems = (
      isIeltsSchema
        ? [
            { key: "fluency_coherence", scoreKey: "fluency_coherence", shortCode: "FC", label: "⚡ Fluency and coherence (Độ trôi chảy & Mạch lạc)" },
            { key: "lexical_resource", scoreKey: "lexical_resource", shortCode: "LR", label: "💬 Lexical resource (Nguồn từ vựng)" },
            { key: "grammatical_range_accuracy", scoreKey: "grammatical_range_accuracy", shortCode: "GRA", label: "📐 Grammatical range and accuracy (Ngữ pháp)" },
            { key: "pronunciation", scoreKey: "pronunciation", shortCode: "P", label: "🎙️ Pronunciation (Phát âm)" }
          ]
        : [
            { key: "grammar", scoreKey: "grammar", shortCode: "G", label: "📐 Ngữ pháp (Grammar)" },
            { key: "vocabulary", scoreKey: "vocabulary", shortCode: "V", label: "💬 Từ vựng (Vocabulary)" },
            { key: "pronunciation", scoreKey: "pronunciation", shortCode: "P", label: "🎙️ Phát âm (Pronunciation)" },
            { key: "fluency", scoreKey: "fluency", shortCode: "F", label: "⚡ Độ trôi chảy (Fluency)" },
            { key: "discourse_management", scoreKey: "discourse_management", shortCode: "DM", label: "🧭 Tổ chức & Phát triển ý (Discourse Management)" }
          ]
    ).filter(item => criteria[item.key] || (criterionScores && criterionScores[item.scoreKey] !== null && criterionScores[item.scoreKey] !== undefined));

    return `
      <div class="ai-review-panel">
        <div class="ai-review-summary">
          <div class="ai-review-badges">
            ${
              hideBandAndScore
                ? `<span class="ai-level-badge">Chỉnh sửa &amp; Góp ý bài nói</span>`
                : `
                  ${
                    cleanBand
                      ? `<span class="ai-band-badge ${getBandToneClass(cleanBand)}">${isIeltsSchema ? `IELTS Overall: ${escapeHtml(cleanBand)}` : `Đánh giá: ${escapeHtml(cleanBand)}`}</span>`
                      : `<span class="ai-level-badge">Bài chấm cũ chưa có điểm — bấm Chấm lại để cập nhật</span>`
                  }
                  <span class="ai-level-badge">${isIeltsSchema ? "IELTS Band Descriptors" : "IELTS Speaking Part 1"}</span>
                  ${showAssessNote ? `<span class="ai-assess-text">${escapeHtml(rawAssessClean)}</span>` : ""}
                `
            }
          </div>
          ${cleanOverallComment ? `<p class="ai-overall-comment">${escapeHtml(cleanOverallComment)}</p>` : ""}
          ${
            cleanNextTip
              ? `<div class="ai-next-step-tip"><strong>💡 Hướng nâng band tiếp theo:</strong> ${escapeHtml(cleanNextTip)}</div>`
              : ""
          }

          ${
            criteriaItems.length > 0
              ? `
              <div class="ai-criteria-grid">
                ${criteriaItems
                  .map(item => {
                    const rawCritScore = criterionScores ? Number(criterionScores[item.scoreKey]) : NaN;
                    const showCritScore =
                      (isIeltsSchema || isTeacherView) &&
                      criterionScores &&
                      criterionScores[item.scoreKey] !== null &&
                      criterionScores[item.scoreKey] !== undefined &&
                      criterionScores[item.scoreKey] !== "" &&
                      Number.isFinite(rawCritScore);
                    const scoreTagText = isIeltsSchema
                      ? `Band ${Math.round(rawCritScore)}`
                      : `${rawCritScore.toFixed(1)}/10`;
                    const bodyText = isIeltsSchema
                      ? String(criteria[item.key] || "").trim()
                      : stripLegacyVstepScores(criteria[item.key]);
                    return `
                    <div class="ai-criteria-item">
                      <div class="ai-criteria-head">
                        <div class="ai-criteria-label">${escapeHtml(item.label)}</div>
                        ${
                          showCritScore
                            ? `<span class="ai-criteria-score-tag">${escapeHtml(scoreTagText)}</span>`
                            : ""
                        }
                      </div>
                      <div class="ai-criteria-text">${escapeHtml(bodyText)}</div>
                    </div>
                  `;
                  })
                  .join("")}
              </div>
            `
              : ""
          }
        </div>

        <div class="ai-review-block">
          <div class="ai-block-title">1. Lời nói nhận diện từ bản ghi âm &amp; đánh dấu chỗ cần chỉnh</div>
          ${
            transcriptSource === "browser_fallback"
              ? `<div style="font-size:12px;color:#B45309;background:#FFFBEB;border:1px solid #FDE68A;border-radius:6px;padding:6px 10px;margin-bottom:8px;line-height:1.45;">⚠️ ${escapeHtml(String(audioFallbackReason || "Không đọc được file âm thanh gốc nên tạm chấm theo transcript trình duyệt.").replace(/\bAI\s+chấm\b/gi, "tạm chấm").replace(/\bAI\b/g, "hệ thống"))}</div>`
              : ""
          }
          <div class="ai-inline-essay">${buildInlineHighlightedTranscript(spokenText, corrections)}</div>
        </div>

        <div class="ai-review-block">
          <div class="ai-block-title">2. Chỉnh phát âm &amp; trọng âm từ cụ thể (${pronFixes.length} từ)</div>
          ${
            pronFixes.length === 0
              ? `<p class="ai-clean-note">✓ Các từ trong bài nói của bạn đều nghe rõ chữ, không có từ nào phát âm sai gây khó hiểu.</p>`
              : `
              <div class="ai-pron-grid">
                ${pronFixes
                  .map(
                    p => `
                    <div class="ai-pron-card">
                      <div class="ai-pron-top">
                        <button
                          type="button"
                          class="vocab-word-click-btn"
                          data-speak-word="${escapeHtml(p.word)}"
                          title="Bấm để nghe phát âm chuẩn: ${escapeHtml(p.word)}"
                        >
                          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>
                          <span>${escapeHtml(p.word)}</span>
                        </button>
                        ${p.ipa ? `<span class="ai-pron-ipa">${escapeHtml(p.ipa)}</span>` : ""}
                      </div>
                      <p class="ai-pron-issue">${escapeHtml(p.issue_vi)}</p>
                    </div>
                  `
                  )
                  .join("")}
              </div>
            `
          }
        </div>

        <div class="ai-review-block">
          <div class="ai-block-title">3. Góp ý Ngữ pháp, Dùng từ tự nhiên &amp; Nâng cấp diễn đạt (${corrections.length} mục)</div>
          ${
            corrections.length === 0
              ? `<p class="ai-clean-note">✓ Câu trả lời diễn đạt tự nhiên, rõ ý và chuẩn xác.</p>`
              : `
              <div class="ai-corr-table-wrap">
                <table class="ai-corr-table">
                  <thead>
                    <tr>
                      <th style="width:36px;">#</th>
                      <th style="width:36%;">Cách nói cũ → Tự nhiên hơn</th>
                      <th style="width:120px;">Nhóm lỗi</th>
                      <th>Giải thích &amp; Cách diễn đạt tự nhiên</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${corrections
                      .map((c, idx) => {
                        const num = c.id || idx + 1;
                        const isUpgrade = isUpgradeOnlyCategory(c.category);
                        return `
                          <tr>
                            <td class="ai-col-num">${num}</td>
                            <td class="ai-col-diff">
                              <div class="ai-diff-orig" ${isUpgrade ? 'style="text-decoration:none;color:#3F3F46;font-weight:600;"' : ""}>${isUpgrade ? `<span style="font-size:11px;font-weight:700;color:#2563EB;background:#EFF6FF;border:1px solid #BFDBFE;padding:1px 5px;border-radius:4px;margin-right:4px;">✓ Đúng</span>` : ""}${escapeHtml(c.original)}</div>
                              <div class="ai-diff-fix-row">
                                <span class="ai-diff-fix">${isUpgrade ? "↗ Gợi ý: " : "→ "}${escapeHtml(c.corrected)}</span>
                                ${renderSpeakerMiniBtn(c.corrected, "Nghe")}
                              </div>
                            </td>
                            <td>
                              <span class="ai-cat-pill ${getSpeakingCategoryBadgeClass(c.category)}">${escapeHtml(c.category || "Ngữ pháp")}</span>
                            </td>
                            <td class="ai-col-why">${escapeHtml(c.explanation_vi || "")}</td>
                          </tr>
                        `;
                      })
                      .join("")}
                  </tbody>
                </table>
              </div>
            `
          }
        </div>

        ${
          ideaExpansions.length > 0
            ? `
            <div class="ai-review-block">
              <div class="ai-block-title">4. Gợi ý mở rộng &amp; phát triển ý sâu hơn</div>
              <div class="ai-ideas-list">
                ${ideaExpansions
                  .map(it => {
                    const enText = it.suggested_en || it.suggested_sentences_en || "";
                    return `
                      <div class="ai-idea-card">
                        <div class="ai-idea-head-row">
                          ${it.where_vi ? `<div class="ai-idea-where">${escapeHtml(it.where_vi)}</div>` : "<div></div>"}
                          ${enText ? renderSpeakerMiniBtn(enText, "Nghe câu gợi ý") : ""}
                        </div>
                        ${it.issue_vi ? `<p class="ai-idea-issue">${escapeHtml(it.issue_vi)}</p>` : ""}
                        ${enText ? `<div class="ai-idea-en">“${escapeHtml(enText)}”</div>` : ""}
                        ${it.meaning_vi ? `<div class="ai-idea-vi">${escapeHtml(it.meaning_vi)}</div>` : ""}
                      </div>
                    `;
                  })
                  .join("")}
              </div>
            </div>
          `
            : ""
        }

        ${
          naturalVersion
            ? `
            <details class="ai-revised-details" open>
              <summary class="ai-revised-summary">
                <span>✨ Phiên bản diễn đạt hoàn chỉnh, tự nhiên (giữ nguyên ý của bạn${!hideBandAndScore && suggestedLabel ? ` - Gợi ý mức ${escapeHtml(suggestedLabel)}` : ""})</span>
              </summary>
              <div class="ai-revised-body">
                <div style="margin-bottom:8px;">“${escapeHtml(naturalVersion)}”</div>
                <div>${renderSpeakerMiniBtn(naturalVersion, "Nghe mẫu cả câu trả lời để luyện ngữ điệu")}</div>
              </div>
            </details>
          `
            : ""
        }
      </div>
    `;
  }

  const unifiedCloud = {
    CLASS_LIST,
    AUDIO_BUCKET,
    RELEASE_DELAY_HOURS,
    LIVE_LISTENING_CHANNEL,
    EXERCISES_CATALOG,
    getClient,
    getRedirectUrl,
    extractOAuthErrorFromUrl,
    hasAuthCallbackParams,
    signInWithGoogle,
    escapeHtml,
    formatDuration,
    formatDateTime,
    formatRemainingTime,
    normalizeClassName,
    parseFullNameAndClass,
    formatStoredFullName,
    getInitials,
    renderGoogleIconSvg,
    estimateIeltsBand,
    getBandColorClass,
    renderResultsBreakdownHtml,
    fetchAllRows,
    uploadRecording,
    deleteRecording,
    deleteRecordings,
    getSignedAudioUrls,
    invalidateSignedAudioUrl,
    clearSignedAudioUrlCache,
    invokeGradeSpeaking,
    invokeProcessSpeakingQueue,
    isCorrectionOnlyClass,
    formatCleanBandLabel,
    getBandToneClass,
    renderSpeakingReviewHtml
  };

  window.ListeningCloud = unifiedCloud;
  window.SpeakingCloud = unifiedCloud;
})();
