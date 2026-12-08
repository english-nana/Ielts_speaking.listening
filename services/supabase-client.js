// ============================================================================
// SUPABASE CLOUD SERVICE — AUTH, STORAGE, PAGINATED DB & EDGE FUNCTION CLIENT
// Exposes unified window.ListeningCloud / window.SpeakingCloud API by composing
// IeltsHelpers + ReviewRenderers + Supabase operations for full compatibility.
// ============================================================================

(function () {
  "use strict";

  const AUDIO_BUCKET = "speaking-recordings";
  const RELEASE_DELAY_HOURS = 6;
  const LIVE_LISTENING_CHANNEL = "ielts-listening-live-v1";

  const SIGNED_URL_TTL_SEC = 7200;
  const SIGNED_URL_CACHE_MS = 90 * 60 * 1000;
  const SIGNED_URL_MAX_ENTRIES = 1000;
  const UPLOAD_TIMEOUT_MS = 30000;

  const signedUrlCache = new Map();
  const inFlightSignedUrls = new Map();
  let cachedClient = null;
  let refreshSessionInFlight = null;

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
    } catch (_e) {}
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
      if (error) return { data: allRows, error };
      const chunk = Array.isArray(data) ? data : [];
      for (let i = 0; i < chunk.length; i++) allRows.push(chunk[i]);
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
    } catch (_e) {}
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
      } catch (_e) {}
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
          } catch (_e) {}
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
              apikey: anonKey,
              Authorization: `Bearer ${accessToken}`
            },
            body: JSON.stringify(payload)
          },
          timeoutMs
        );
        if (res.status === 401 && authTry === 0) continue;

        const rawText = await res.text().catch(() => "");
        let parsed = null;
        try { parsed = rawText ? JSON.parse(rawText) : null; } catch (_e) {}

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

  async function invokeGradeSpeaking(attemptId, options) {
    if (!attemptId) return { ok: false, error: "Chưa kết nối Supabase." };
    const opts = options || {};
    const helpers = window.IeltsHelpers || {};
    const refSample =
      opts.referenceSample ||
      (typeof helpers.getSpeakingReferenceSample === "function"
        ? helpers.getSpeakingReferenceSample(opts.questionId, opts.topicId)
        : null);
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

  const H = window.IeltsHelpers || {};
  const R = window.ReviewRenderers || {};

  const unifiedCloud = {
    CLASS_LIST: H.CLASS_LIST || ["IELTS Basic"],
    AUDIO_BUCKET,
    RELEASE_DELAY_HOURS,
    LIVE_LISTENING_CHANNEL,
    EXERCISES_CATALOG: H.EXERCISES_CATALOG || [],
    getClient,
    getRedirectUrl,
    extractOAuthErrorFromUrl,
    hasAuthCallbackParams,
    signInWithGoogle,
    escapeHtml: H.escapeHtml,
    formatDuration: H.formatDuration,
    formatDateTime: H.formatDateTime,
    formatRemainingTime: H.formatRemainingTime,
    normalizeClassName: H.normalizeClassName,
    parseFullNameAndClass: H.parseFullNameAndClass,
    formatStoredFullName: H.formatStoredFullName,
    getInitials: H.getInitials,
    renderGoogleIconSvg: H.renderGoogleIconSvg,
    estimateIeltsBand: H.estimateIeltsBand,
    getBandColorClass: H.getBandColorClass,
    renderResultsBreakdownHtml: R.renderResultsBreakdownHtml,
    fetchAllRows,
    uploadRecording,
    deleteRecording,
    deleteRecordings,
    getSignedAudioUrls,
    invalidateSignedAudioUrl,
    clearSignedAudioUrlCache,
    invokeGradeSpeaking,
    invokeProcessSpeakingQueue,
    isCorrectionOnlyClass: H.isCorrectionOnlyClass,
    formatCleanBandLabel: H.formatCleanBandLabel,
    getBandToneClass: H.getBandToneClass,
    renderSpeakingReviewHtml: R.renderSpeakingReviewHtml
  };

  window.ListeningCloud = unifiedCloud;
  window.SpeakingCloud = unifiedCloud;
})();
