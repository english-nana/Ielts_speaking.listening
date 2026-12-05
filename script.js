// ============================================================================
// IELTS LISTENING — UNIT THREE: SURVIVAL ENGLISH
// Interactive Studio Engine, Audio/TTS Player, Auto-Grader & Supabase Cloud Sync
// ============================================================================

document.addEventListener('DOMContentLoaded', () => {
    const CLOUD = window.ListeningCloud || null;
    const SPEAKING = window.SpeakingPart1App || null;
    const DATA = window.IELTS_LISTENING_DATA || { EXERCISES: [], byId: {} };
    const EXERCISES = DATA.EXERCISES || [];
    const esc = CLOUD ? CLOUD.escapeHtml : (s => String(s || ''));
    const fmtTime = CLOUD ? CLOUD.formatDateTime : (s => String(s || ''));
    let historyFilter = 'all'; // 'all' | 'listening' | 'speaking'

    // ========================================================================
    // 1. GLOBAL RUNTIME STATE
    // ========================================================================
    let currentAccount = null;
    let currentExerciseId = EXERCISES[0] ? EXERCISES[0].id : 'ex-01';
    let currentLeftTab = 'pre'; // 'pre' | 'script' | 'key'
    let activeMapTargetId = '1';
    let isHighlightModeActive = false;
    let wsFontSize = 15;

    const unlockedScriptSet = new Set();
    const unlockedKeySet = new Set();
    const showAllViSet = new Set();
    const showEvidenceSet = new Set();

    const authState = {
        authMode: 'login',
        authError: '',
        authInfo: '',
        authLoading: false,
        isTeacher: false,
        needsProfileSetup: false,
        profileFormName: '',
        profileFormClass: CLOUD && CLOUD.CLASS_LIST ? CLOUD.CLASS_LIST[0] : 'IELTS Basic',
        profileFormError: '',
        profileSaving: false,
        regSelectedClass: CLOUD && CLOUD.CLASS_LIST ? CLOUD.CLASS_LIST[0] : 'IELTS Basic',
        submissionsByExId: {},
        notifOpen: false,
        notifPollTimer: null,
        isSubmitting: false,
        localPreviewMode: false
    };

    // Debounced Draft Saver (matches VSTEP Writing)
    const draftSaver = (() => {
        const pending = new Map();
        let timerId = null;

        const flush = () => {
            if (timerId) {
                clearTimeout(timerId);
                timerId = null;
            }
            if (pending.size === 0) return;
            pending.forEach((val, key) => {
                try { localStorage.setItem(key, val); } catch (e) {}
            });
            pending.clear();
        };

        const schedule = (key, value) => {
            pending.set(key, value);
            if (!timerId) {
                timerId = setTimeout(flush, 250);
            }
        };

        window.addEventListener('pagehide', flush);
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'hidden') flush();
        });

        return { schedule, flush };
    })();

    function getUserScopedKey(baseKey) {
        return currentAccount && currentAccount.id ? `${baseKey}__${currentAccount.id}` : baseKey;
    }

    function getDraftKey(exId) {
        return getUserScopedKey(`ielts_listen_draft_${exId}`);
    }

    function getLocalSubStoreKey() {
        return getUserScopedKey('ielts_listen_local_subs_v1');
    }

    function loadLocalFallbackSubs() {
        try {
            const raw = localStorage.getItem(getLocalSubStoreKey());
            return raw ? JSON.parse(raw) : {};
        } catch (e) {
            return {};
        }
    }

    function saveLocalFallbackSub(exId, row) {
        try {
            const map = loadLocalFallbackSubs();
            map[exId] = row;
            localStorage.setItem(getLocalSubStoreKey(), JSON.stringify(map));
        } catch (e) {}
    }

    function loadDraftAnswers(exId) {
        try {
            const raw = localStorage.getItem(getDraftKey(exId));
            return raw ? JSON.parse(raw) : {};
        } catch (e) {
            return {};
        }
    }

    function saveDraftAnswers(exId, answersObj) {
        draftSaver.schedule(getDraftKey(exId), JSON.stringify(answersObj || {}));
        const hintEl = document.getElementById('ws-autosave-hint');
        if (hintEl) {
            hintEl.textContent = 'Đã lưu nháp ✓';
            clearTimeout(hintEl._t);
            hintEl._t = setTimeout(() => {
                hintEl.textContent = 'Tự động lưu nháp';
            }, 1400);
        }
    }

    // ========================================================================
    // 2B. LIVE LISTENING REALTIME SYNC (STUDENT BROADCASTER + TEACHER LIVE MIRROR)
    // ========================================================================
    const liveSync = (() => {
        const tabId = Math.random().toString(36).slice(2, 8);
        let channel = null;
        let subscribed = false;
        let connStatus = 'idle'; // 'idle' | 'connecting' | 'connected' | 'error'
        let inListeningStudio = false;
        let activeQuestionId = '';
        let lastChangedQuestionId = '';
        let sendTimer = null;
        let lastAudioBroadcastAt = 0;
        let connectedUserId = '';
        let connectedAsTeacher = false;

        // Teacher receiver state (runs inside index.html Listening Studio when authState.isTeacher === true)
        let teacherWatchEnabled = true;
        let teacherAutoCheck = true;
        let studentSessionsByKey = {};
        let selectedStudentKey = '';
        let isApplyingLiveToDom = false;

        function isTeacherMode() {
            return Boolean(authState && authState.isTeacher);
        }

        function getSessionKey() {
            const uid = currentAccount && currentAccount.id ? currentAccount.id : 'anon';
            return `${isTeacherMode() ? 'teacher' : 'student'}:${uid}:${tabId}`;
        }

        function getPresencePayload() {
            if (isTeacherMode()) {
                return {
                    role: 'teacher',
                    sessionKey: getSessionKey(),
                    teacherId: currentAccount ? currentAccount.id : '',
                    updatedAt: Date.now()
                };
            }
            const ex = inListeningStudio && currentExerciseId ? DATA.byId[currentExerciseId] : null;
            return {
                role: 'student',
                sessionKey: getSessionKey(),
                studentId: currentAccount ? currentAccount.id : '',
                studentName: currentAccount ? (currentAccount.name || currentAccount.email || 'Học viên') : '',
                studentEmail: currentAccount ? (currentAccount.email || '') : '',
                studentClass: currentAccount ? (currentAccount.className || '') : '',
                inListeningStudio: Boolean(inListeningStudio && ex),
                exerciseId: ex ? ex.id : '',
                updatedAt: Date.now()
            };
        }

        function buildStudentPayload(reason) {
            const ex = inListeningStudio && currentExerciseId ? DATA.byId[currentExerciseId] : null;
            const answers = ex ? collectAnswersFromDom(ex) : {};
            const answeredCount = ex ? countAnswered(ex, answers) : 0;
            const totalQuestions = ex ? (ex.questions || []).length : 0;
            const audioPlaying = Boolean(audioEl && !audioEl.paused && !audioEl.ended) || Boolean(audioState && audioState.ttsPlaying);
            const curSec = audioEl && Number.isFinite(audioEl.currentTime) ? Math.floor(audioEl.currentTime) : 0;
            const durSec = audioEl && Number.isFinite(audioEl.duration) ? Math.floor(audioEl.duration) : 0;

            return {
                ...getPresencePayload(),
                answers,
                answeredCount,
                totalQuestions,
                activeQuestionId: inListeningStudio ? (activeQuestionId || '') : '',
                lastChangedQuestionId: inListeningStudio ? (lastChangedQuestionId || '') : '',
                audio: {
                    playing: audioPlaying,
                    currentTime: curSec,
                    duration: durSec,
                    rate: audioEl ? (audioEl.playbackRate || 1) : 1
                },
                reason: reason || 'update',
                updatedAt: Date.now()
            };
        }

        function sendNow(reason) {
            if (sendTimer) {
                clearTimeout(sendTimer);
                sendTimer = null;
            }
            if (isTeacherMode() || isApplyingLiveToDom) return;
            if (!channel || !subscribed || !currentAccount || authState.localPreviewMode) return;
            try {
                channel.send({
                    type: 'broadcast',
                    event: 'live_state',
                    payload: buildStudentPayload(reason)
                });
            } catch (e) {}
        }

        function updatePresence() {
            if (!channel || !subscribed || !currentAccount || authState.localPreviewMode) return;
            try {
                channel.track(getPresencePayload());
            } catch (e) {}
        }

        function scheduleSend(reason, immediate) {
            if (isTeacherMode() || isApplyingLiveToDom) return;
            if (!channel || !subscribed || !currentAccount || authState.localPreviewMode) return;
            if (immediate) {
                sendNow(reason);
                return;
            }
            if (sendTimer) clearTimeout(sendTimer);
            sendTimer = setTimeout(() => {
                sendTimer = null;
                sendNow(reason);
            }, 120);
        }

        function requestSnapshot() {
            if (!isTeacherMode() || !channel || !subscribed) return;
            try {
                channel.send({
                    type: 'broadcast',
                    event: 'request_snapshot',
                    payload: { requestedAt: Date.now() }
                });
            } catch (e) {}
        }

        function getOrderedStudents() {
            const list = Object.values(studentSessionsByKey).filter(s => s && s.sessionKey && s.role !== 'teacher');
            list.sort((a, b) => {
                const aSame = a.inListeningStudio && a.exerciseId === currentExerciseId ? 2 : (a.inListeningStudio && a.exerciseId ? 1 : 0);
                const bSame = b.inListeningStudio && b.exerciseId === currentExerciseId ? 2 : (b.inListeningStudio && b.exerciseId ? 1 : 0);
                if (aSame !== bSame) return bSame - aSame;
                return (b.updatedAt || 0) - (a.updatedAt || 0);
            });
            return list;
        }

        function getActiveStudent() {
            const list = getOrderedStudents();
            if (!list.length) return null;
            if (selectedStudentKey && studentSessionsByKey[selectedStudentKey]) {
                return studentSessionsByKey[selectedStudentKey];
            }
            selectedStudentKey = list[0].sessionKey;
            return list[0];
        }

        function applyLiveAnswersToWorksheet(ex, session) {
            if (!wsBodyEl || !ex || !session) return;
            const answers = session.answers || {};
            const activeQid = String(session.activeQuestionId || '');
            const showCheck = teacherAutoCheck;

            isApplyingLiveToDom = true;
            try {
                // 1. Standard text inputs (cloze, sentences, form-grid, campus-map, news, mcq-cloze, notes-table, tv-radio, sports)
                wsBodyEl.querySelectorAll('[data-q-input]').forEach(inp => {
                    const qid = inp.getAttribute('data-q-input');
                    const val = String(answers[qid] || '');
                    if (inp.value !== val) inp.value = val;
                    inp.classList.toggle('is-live-focused', activeQid === String(qid));

                    const q = (ex.questions || []).find(item => String(item.id) === String(qid));
                    const corrEl = wsBodyEl.querySelector(`[data-q-corr="${qid}"]`);
                    const trimmed = val.trim();
                    if (showCheck && q && trimmed) {
                        const ok = checkSingleAnswer(q, trimmed);
                        inp.classList.toggle('is-correct', ok);
                        inp.classList.toggle('is-wrong', !ok);
                        if (corrEl) {
                            if (ok) {
                                corrEl.style.display = 'none';
                                corrEl.textContent = '';
                            } else {
                                corrEl.style.display = 'inline-flex';
                                corrEl.textContent = `→ ${q.answerDisplay}`;
                            }
                        }
                    } else {
                        inp.classList.remove('is-correct', 'is-wrong');
                        if (corrEl) {
                            corrEl.style.display = 'none';
                            corrEl.textContent = '';
                        }
                    }
                });

                // 2. Ex 3 Menu Matrix
                if (ex.worksheet.kind === 'menu-matrix') {
                    const ticks = answers.ticks || {};
                    const expectedSet = new Set((ex.questions || []).map(q => q.id));
                    wsBodyEl.querySelectorAll('[data-menu-tick]').forEach(btn => {
                        const key = btn.getAttribute('data-menu-tick');
                        const checked = Boolean(ticks[key]);
                        btn.classList.remove('res-correct', 'res-wrong', 'res-missed');
                        btn.classList.toggle('checked', checked);
                        btn.textContent = checked ? '✓' : '';
                        if (showCheck && checked) {
                            if (expectedSet.has(key)) btn.classList.add('res-correct');
                            else { btn.classList.add('res-wrong'); btn.textContent = '✗'; }
                        }
                    });
                }

                // 3. Ex 8 Campus Map SVG & active target row
                if (ex.worksheet.kind === 'campus-map') {
                    const wrap = document.getElementById('campus-map-svg-wrap');
                    if (wrap) {
                        wrap.innerHTML = renderCampusMapSvg(answers);
                    }
                    wsBodyEl.querySelectorAll('[data-map-row]').forEach(r => {
                        r.classList.toggle('active-target', r.getAttribute('data-map-row') === activeQid);
                    });
                }

                // 4. Ex 10 Landlady Table
                if (ex.worksheet.kind === 'landlady-table') {
                    (ex.worksheet.rows || []).forEach(r => {
                        const val = String(answers[r.id] || '');
                        const isDisallowed = val === 'not_allowed';
                        const crossBtn = wsBodyEl.querySelector(`[data-ll-cross="${r.id}"]`);
                        const txt = wsBodyEl.querySelector(`[data-ll-text="${r.id}"]`);
                        const corrEl = wsBodyEl.querySelector(`[data-q-corr="${r.id}"]`);
                        const q = (ex.questions || []).find(item => String(item.id) === String(r.id));

                        if (crossBtn) {
                            crossBtn.classList.toggle('active', isDisallowed);
                            crossBtn.textContent = isDisallowed ? '✗ Not allowed' : 'Đánh dấu ✗';
                        }
                        if (txt) {
                            txt.disabled = isDisallowed;
                            const nextText = isDisallowed ? '' : val;
                            if (txt.value !== nextText) txt.value = nextText;
                            txt.placeholder = isDisallowed ? 'Đã chọn: Không cho phép (✗)' : 'Nhập điều kiện nếu được phép...';
                            txt.classList.toggle('is-live-focused', activeQid === String(r.id) && !isDisallowed);
                            txt.classList.remove('is-correct', 'is-wrong');
                            if (showCheck && q && val.trim()) {
                                const ok = q.kind === 'landlady-disallow' ? isDisallowed : checkSingleAnswer(q, val.trim());
                                if (!isDisallowed) {
                                    txt.classList.toggle('is-correct', ok);
                                    txt.classList.toggle('is-wrong', !ok);
                                }
                                if (corrEl) {
                                    if (ok) { corrEl.style.display = 'none'; corrEl.textContent = ''; }
                                    else { corrEl.style.display = 'inline-flex'; corrEl.textContent = `→ ${q.answerDisplay}`; }
                                }
                            } else if (corrEl) {
                                corrEl.style.display = 'none';
                                corrEl.textContent = '';
                            }
                        }
                    });
                }

                // 5. Ex 11 Pick 3 Headlines
                if (ex.worksheet.kind === 'news-mixed') {
                    const picked = Array.isArray(answers.headlines) ? answers.headlines : [];
                    wsBodyEl.querySelectorAll('[data-headline-key]').forEach(row => {
                        const k = row.getAttribute('data-headline-key');
                        const sel = picked.includes(k);
                        row.classList.toggle('selected', sel);
                        const box = row.querySelector('.il-tick-btn');
                        if (box) {
                            box.classList.toggle('checked', sel);
                            box.textContent = sel ? '✓' : '';
                        }
                    });
                    const q1 = (ex.questions || []).find(item => String(item.id) === '1');
                    const corr1 = wsBodyEl.querySelector('[data-q-corr="1"]');
                    if (corr1 && q1) {
                        if (showCheck && picked.length > 0) {
                            const expected = [...(q1.expectedSet || [])].sort();
                            const cur = [...picked].sort();
                            const ok = cur.length === expected.length && cur.every((v, i) => v === expected[i]);
                            corr1.style.display = ok ? 'none' : 'inline-flex';
                            corr1.textContent = ok ? '' : `→ ${q1.answerDisplay}`;
                        } else {
                            corr1.style.display = 'none';
                            corr1.textContent = '';
                        }
                    }
                }

                // 6. Ex 12 MCQ
                if (ex.worksheet.kind === 'mcq-cloze') {
                    (ex.worksheet.mcqs || []).forEach(m => {
                        const cur = String(answers[m.id] || '').toUpperCase();
                        const q = (ex.questions || []).find(item => String(item.id) === String(m.id));
                        const ok = q && cur ? checkSingleAnswer(q, cur) : false;
                        wsBodyEl.querySelectorAll(`[data-mcq-pick="${m.id}"]`).forEach(btn => {
                            const isSel = btn.getAttribute('data-mcq-val') === cur;
                            btn.classList.toggle('selected', isSel);
                            btn.classList.remove('is-correct', 'is-wrong');
                            if (showCheck && isSel && q) {
                                btn.classList.add(ok ? 'is-correct' : 'is-wrong');
                            }
                        });
                        const corrEl = wsBodyEl.querySelector(`[data-q-corr="${m.id}"]`);
                        if (corrEl && q) {
                            if (showCheck && cur && !ok) {
                                corrEl.style.display = 'inline-flex';
                                corrEl.textContent = `→ ${q.answerDisplay}`;
                            } else {
                                corrEl.style.display = 'none';
                                corrEl.textContent = '';
                            }
                        }
                    });
                }

                // 7. Ex 15 True/False
                if (ex.worksheet.kind === 'sports-mixed') {
                    (ex.worksheet.statements || []).forEach(st => {
                        const cur = String(answers[st.id] || '').toUpperCase();
                        const q = (ex.questions || []).find(item => String(item.id) === String(st.id));
                        const ok = q && cur ? checkSingleAnswer(q, cur) : false;
                        wsBodyEl.querySelectorAll(`[data-tf-pick="${st.id}"]`).forEach(btn => {
                            const isSel = btn.getAttribute('data-tf-val') === cur;
                            btn.classList.toggle('selected', isSel);
                            btn.classList.remove('is-correct', 'is-wrong');
                            if (showCheck && isSel && q) {
                                btn.classList.add(ok ? 'is-correct' : 'is-wrong');
                            }
                        });
                        const corrEl = wsBodyEl.querySelector(`[data-q-corr="${st.id}"]`);
                        if (corrEl && q) {
                            if (showCheck && cur && !ok) {
                                corrEl.style.display = 'inline-flex';
                                corrEl.textContent = `→ ${q.answerDisplay}`;
                            } else {
                                corrEl.style.display = 'none';
                                corrEl.textContent = '';
                            }
                        }
                    });
                }

                updateAnsweredStatus(ex);
                if (activeQid) setActiveBottomNavPill(activeQid);
            } finally {
                isApplyingLiveToDom = false;
            }
        }

        function updateTeacherLiveUI() {
            const btn = document.getElementById('btn-teacher-live-watch');
            const dot = document.getElementById('teacher-live-dot');
            const btnLabel = document.getElementById('teacher-live-btn-label');
            const banner = document.getElementById('teacher-live-banner');
            const isT = isTeacherMode();

            if (!isT) {
                if (btn) btn.style.display = 'none';
                if (banner) { banner.style.display = 'none'; banner.innerHTML = ''; }
                return;
            }

            const students = getOrderedStudents();
            const activeStu = getActiveStudent();
            const sameEx = Boolean(activeStu && activeStu.inListeningStudio && activeStu.exerciseId && activeStu.exerciseId === currentExerciseId);
            const otherEx = Boolean(activeStu && activeStu.inListeningStudio && activeStu.exerciseId && activeStu.exerciseId !== currentExerciseId);

            if (btn) {
                btn.style.display = 'inline-flex';
                btn.classList.toggle('is-on', teacherWatchEnabled);
                btn.classList.toggle('is-streaming', teacherWatchEnabled && sameEx);
                if (dot) {
                    dot.classList.toggle('is-online', students.length > 0 && teacherWatchEnabled);
                    dot.classList.toggle('is-connecting', students.length === 0 && connStatus === 'connecting');
                }
                if (btnLabel) {
                    btnLabel.textContent = 'Live';
                }
                if (!teacherWatchEnabled) btn.title = 'Live đang tắt — bấm để bật xem học viên gõ trực tiếp';
                else if (sameEx) btn.title = `Đang xem Live: ${activeStu.studentName || 'Học viên'} (bấm để tắt)`;
                else if (students.length > 0) btn.title = `Live: ${students.length} học viên đang online (bấm để tắt)`;
                else btn.title = 'Live đang bật — đang chờ học viên mở bài';
            }

            if (!banner || !inListeningStudio) {
                if (banner && !inListeningStudio) banner.style.display = 'none';
                return;
            }

            if (!teacherWatchEnabled) {
                banner.style.display = 'none';
                banner.innerHTML = '';
                return;
            }

            banner.style.display = 'flex';
            if (sameEx) {
                const ex = DATA.byId[currentExerciseId];
                const ansCount = ex ? countAnswered(ex, activeStu.answers || {}) : (activeStu.answeredCount || 0);
                const totalQ = ex ? ex.questions.length : (activeStu.totalQuestions || 0);
                const activeQObj = ex ? (ex.questions || []).find(q => String(q.id) === String(activeStu.activeQuestionId || '')) : null;
                const audio = activeStu.audio || {};
                const audioStr = audio.playing
                    ? `▶ ${formatClock(audio.currentTime || 0)}`
                    : `⏸ ${formatClock(audio.currentTime || 0)}`;

                banner.className = 'teacher-live-banner';
                banner.innerHTML = `
                    <div class="teacher-live-left">
                        <span class="teacher-live-dot is-online"></span>
                        <strong>Đang xem Live: ${esc(activeStu.studentName || activeStu.studentEmail || 'Học viên')}</strong>
                        <span class="teacher-live-chip green">Đã điền ${ansCount}/${totalQ}</span>
                        ${activeStu.reason === 'submit'
                            ? `<span class="teacher-live-chip green">✓ Vừa nộp bài</span>`
                            : (activeQObj ? `<span class="teacher-live-chip typing">⚡ Đang gõ ${esc(activeQObj.label)}</span>` : '')}
                        <span class="teacher-live-chip">${esc(audioStr)}</span>
                    </div>
                    <div class="teacher-live-right">
                        <button type="button" class="teacher-live-action ${teacherAutoCheck ? 'active' : ''}" id="btn-live-toggle-check" title="Bật/tắt tự chấm đúng-sai ngay trên ô học viên gõ">
                            ${teacherAutoCheck ? '👁 Tự chấm: Bật' : '🙈 Tự chấm: Tắt'}
                        </button>
                        <button type="button" class="teacher-live-action" id="btn-live-sync-now" title="Đồng bộ lại ngay">↻</button>
                        <button type="button" class="teacher-live-action" id="btn-live-pause-watch" title="Tắt xem Live để tự gõ">Tắt Live</button>
                    </div>
                `;
                if (ex) applyLiveAnswersToWorksheet(ex, activeStu);
            } else if (otherEx) {
                const targetEx = DATA.byId[activeStu.exerciseId];
                banner.className = 'teacher-live-banner is-other-ex';
                banner.innerHTML = `
                    <div class="teacher-live-left">
                        <span class="teacher-live-dot is-online"></span>
                        <span><strong>${esc(activeStu.studentName || 'Học viên')}</strong> đang mở bài <strong>${targetEx ? `Ex ${esc(targetEx.num)} — ${esc(targetEx.title)}` : esc(activeStu.exerciseId)}</strong></span>
                    </div>
                    <div class="teacher-live-right">
                        <button type="button" class="teacher-live-action primary" id="btn-live-follow-ex" data-follow-ex="${esc(activeStu.exerciseId)}">Mở theo học viên →</button>
                        <button type="button" class="teacher-live-action" id="btn-live-pause-watch">Ẩn</button>
                    </div>
                `;
            } else if (activeStu) {
                banner.className = 'teacher-live-banner is-waiting';
                banner.innerHTML = `
                    <div class="teacher-live-left">
                        <span class="teacher-live-dot is-online"></span>
                        <span><strong>${esc(activeStu.studentName || 'Học viên')}</strong> đang trực tuyến (chưa mở bài Listening nào). Khi học viên mở cùng bài này, chữ sẽ tự hiện trực tiếp vào các ô bên dưới.</span>
                    </div>
                    <div class="teacher-live-right">
                        <button type="button" class="teacher-live-action" id="btn-live-sync-now">↻ Đồng bộ</button>
                        <button type="button" class="teacher-live-action" id="btn-live-pause-watch">Tắt Live</button>
                    </div>
                `;
            } else {
                banner.className = 'teacher-live-banner is-waiting';
                banner.innerHTML = `
                    <div class="teacher-live-left">
                        <span class="teacher-live-dot ${connStatus === 'connecting' ? 'is-connecting' : ''}"></span>
                        <span><strong>Chế độ Live HV đang bật</strong> — đang chờ học viên mở bài Listening này trên máy của họ.</span>
                    </div>
                    <div class="teacher-live-right">
                        <button type="button" class="teacher-live-action" id="btn-live-sync-now">↻ Kiểm tra</button>
                        <button type="button" class="teacher-live-action" id="btn-live-pause-watch">Tắt Live</button>
                    </div>
                `;
            }

            // Bind banner actions
            const btnCheck = document.getElementById('btn-live-toggle-check');
            if (btnCheck) {
                btnCheck.onclick = () => {
                    teacherAutoCheck = !teacherAutoCheck;
                    updateTeacherLiveUI();
                };
            }
            const btnSync = document.getElementById('btn-live-sync-now');
            if (btnSync) {
                btnSync.onclick = () => requestSnapshot();
            }
            const btnPause = document.getElementById('btn-live-pause-watch');
            if (btnPause) {
                btnPause.onclick = () => toggleTeacherWatch(false);
            }
            const btnFollow = document.getElementById('btn-live-follow-ex');
            if (btnFollow) {
                btnFollow.onclick = () => {
                    const exId = btnFollow.getAttribute('data-follow-ex');
                    if (exId && DATA.byId[exId]) openExercise(exId);
                };
            }
        }

        function toggleTeacherWatch(nextVal) {
            if (!isTeacherMode()) return;
            const prev = teacherWatchEnabled;
            teacherWatchEnabled = typeof nextVal === 'boolean' ? nextVal : !teacherWatchEnabled;
            if (prev && !teacherWatchEnabled) {
                // Restore teacher's own worksheet state cleanly
                const ex = DATA.byId[currentExerciseId];
                if (ex && inListeningStudio) {
                    renderExerciseStudio(ex);
                }
            } else if (teacherWatchEnabled) {
                requestSnapshot();
            }
            updateTeacherLiveUI();
        }

        function syncTeacherFromPresence() {
            if (!channel || !isTeacherMode()) return;
            const pState = channel.presenceState() || {};
            const presentKeys = new Set();
            Object.values(pState).forEach(metas => {
                (metas || []).forEach(m => {
                    if (!m || m.role === 'teacher') return;
                    const key = m.sessionKey || (m.studentId ? `student:${m.studentId}` : '');
                    if (!key) return;
                    presentKeys.add(key);
                    const existing = studentSessionsByKey[key] || {};
                    studentSessionsByKey[key] = {
                        ...existing,
                        ...m,
                        sessionKey: key,
                        answers: existing.exerciseId === m.exerciseId ? (existing.answers || {}) : {}
                    };
                });
            });
            Object.keys(studentSessionsByKey).forEach(k => {
                if (!presentKeys.has(k)) {
                    delete studentSessionsByKey[k];
                    if (selectedStudentKey === k) selectedStudentKey = '';
                }
            });
            updateTeacherLiveUI();
        }

        function connect() {
            if (!CLOUD || authState.localPreviewMode || !currentAccount || !currentAccount.id) return;
            const client = CLOUD.getClient();
            if (!client || typeof client.channel !== 'function') return;
            const asTeacher = isTeacherMode();
            if (channel && connectedUserId === currentAccount.id && connectedAsTeacher === asTeacher) {
                updatePresence();
                if (asTeacher) {
                    requestSnapshot();
                    updateTeacherLiveUI();
                } else {
                    sendNow('refresh');
                }
                return;
            }
            disconnect();
            connectedUserId = currentAccount.id;
            connectedAsTeacher = asTeacher;
            connStatus = 'connecting';
            if (asTeacher) updateTeacherLiveUI();

            const channelName = CLOUD.LIVE_LISTENING_CHANNEL || 'ielts-listening-live-v1';
            try {
                channel = client.channel(channelName, {
                    config: {
                        broadcast: { self: false, ack: false },
                        presence: { key: getSessionKey() }
                    }
                });

                if (asTeacher) {
                    channel
                        .on('broadcast', { event: 'live_state' }, ({ payload }) => {
                            if (!payload || payload.role === 'teacher') return;
                            const key = payload.sessionKey || (payload.studentId ? `student:${payload.studentId}` : '');
                            if (!key) return;
                            const prev = studentSessionsByKey[key] || {};
                            studentSessionsByKey[key] = {
                                ...prev,
                                ...payload,
                                sessionKey: key,
                                updatedAt: payload.updatedAt || Date.now()
                            };
                            updateTeacherLiveUI();
                        })
                        .on('broadcast', { event: 'live_leave' }, ({ payload }) => {
                            if (payload && payload.sessionKey) {
                                delete studentSessionsByKey[payload.sessionKey];
                                if (selectedStudentKey === payload.sessionKey) selectedStudentKey = '';
                                updateTeacherLiveUI();
                            }
                        })
                        .on('presence', { event: 'sync' }, () => syncTeacherFromPresence())
                        .on('presence', { event: 'join' }, () => {
                            syncTeacherFromPresence();
                            requestSnapshot();
                        })
                        .on('presence', { event: 'leave' }, () => syncTeacherFromPresence())
                        .subscribe((status) => {
                            if (status === 'SUBSCRIBED') {
                                subscribed = true;
                                connStatus = 'connected';
                                updatePresence();
                                requestSnapshot();
                            } else if (status === 'CLOSED' || status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
                                subscribed = false;
                                connStatus = status === 'CLOSED' ? 'idle' : 'error';
                            }
                            updateTeacherLiveUI();
                        });
                } else {
                    channel
                        .on('broadcast', { event: 'request_snapshot' }, () => {
                            sendNow('snapshot');
                        })
                        .subscribe((status) => {
                            if (status === 'SUBSCRIBED') {
                                subscribed = true;
                                connStatus = 'connected';
                                updatePresence();
                                sendNow('join');
                            } else if (status === 'CLOSED' || status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
                                subscribed = false;
                                connStatus = status === 'CLOSED' ? 'idle' : 'error';
                            }
                        });
                }
            } catch (e) {
                channel = null;
                subscribed = false;
                connStatus = 'error';
                if (asTeacher) updateTeacherLiveUI();
            }
        }

        function disconnect() {
            if (sendTimer) {
                clearTimeout(sendTimer);
                sendTimer = null;
            }
            if (channel) {
                const ch = channel;
                if (subscribed && !connectedAsTeacher) {
                    try {
                        ch.send({
                            type: 'broadcast',
                            event: 'live_leave',
                            payload: { sessionKey: getSessionKey(), studentId: currentAccount ? currentAccount.id : '' }
                        });
                    } catch (e) {}
                }
                if (subscribed) {
                    try { ch.untrack(); } catch (e) {}
                }
                const client = CLOUD ? CLOUD.getClient() : null;
                if (client && typeof client.removeChannel === 'function') {
                    try { client.removeChannel(ch); } catch (e) {}
                }
            }
            channel = null;
            subscribed = false;
            connStatus = 'idle';
            connectedUserId = '';
            studentSessionsByKey = {};
            selectedStudentKey = '';
            updateTeacherLiveUI();
        }

        function setStudioActive(isActive) {
            const next = Boolean(isActive);
            if (inListeningStudio === next) return;
            inListeningStudio = next;
            if (!next) {
                activeQuestionId = '';
                lastChangedQuestionId = '';
            }
            if (isTeacherMode()) {
                updateTeacherLiveUI();
                if (next && teacherWatchEnabled) requestSnapshot();
                return;
            }
            updatePresence();
            sendNow(next ? 'enter_studio' : 'leave_studio');
        }

        function onOpenExercise() {
            inListeningStudio = true;
            activeQuestionId = '';
            lastChangedQuestionId = '';
            if (isTeacherMode()) {
                updateTeacherLiveUI();
                if (teacherWatchEnabled) requestSnapshot();
                return;
            }
            updatePresence();
            sendNow('open_exercise');
        }

        function notifyChange(qid, immediate) {
            if (isTeacherMode() || isApplyingLiveToDom) return;
            if (qid !== undefined && qid !== null) {
                lastChangedQuestionId = String(qid);
                if (qid) activeQuestionId = String(qid);
            }
            scheduleSend('answer_change', Boolean(immediate));
        }

        function notifyFocus(qid) {
            if (isTeacherMode() || isApplyingLiveToDom) return;
            const nextQid = String(qid || '');
            if (activeQuestionId === nextQid) return;
            activeQuestionId = nextQid;
            scheduleSend('focus', true);
        }

        function notifyAudio(immediate) {
            if (isTeacherMode() || !inListeningStudio) return;
            const now = Date.now();
            if (!immediate && now - lastAudioBroadcastAt < 2500) return;
            lastAudioBroadcastAt = now;
            scheduleSend('audio', Boolean(immediate));
        }

        function isMirroringActive() {
            if (!isTeacherMode() || !teacherWatchEnabled || !inListeningStudio) return false;
            const activeStu = getActiveStudent();
            return Boolean(activeStu && activeStu.inListeningStudio && activeStu.exerciseId === currentExerciseId);
        }

        const watchBtn = document.getElementById('btn-teacher-live-watch');
        if (watchBtn) {
            watchBtn.addEventListener('click', () => {
                toggleTeacherWatch();
            });
        }

        window.addEventListener('beforeunload', () => {
            disconnect();
        });

        return {
            connect,
            disconnect,
            setStudioActive,
            onOpenExercise,
            notifyChange,
            notifyFocus,
            notifyAudio,
            sendNow,
            updateTeacherLiveUI,
            isMirroringActive
        };
    })();

    function getCloudSub(exId) {
        return (authState.submissionsByExId && authState.submissionsByExId[exId]) || null;
    }

    // ========================================================================
    // 2. SPEECH SYNTHESIS (WORD PRONUNCIATION + MISSING TRACK 62 FALLBACK)
    // ========================================================================
    function speakEnglish(text, rate = 0.95) {
        if (!('speechSynthesis' in window) || !text) return;
        try {
            window.speechSynthesis.cancel();
            const utter = new SpeechSynthesisUtterance(text);
            utter.lang = 'en-GB';
            utter.rate = rate;
            const voices = window.speechSynthesis.getVoices();
            const preferred = voices.find(v => /en-GB|en_GB/i.test(v.lang)) || voices.find(v => /^en/i.test(v.lang));
            if (preferred) utter.voice = preferred;
            window.speechSynthesis.speak(utter);
        } catch (e) {}
    }

    // ========================================================================
    // 3. STUDIO AUDIO PLAYER + A-B LOOP + TTS DIALOGUE FALLBACK (EX 10)
    // ========================================================================
    const audioEl = document.getElementById('studio-audio-el');
    const playBtn = document.getElementById('audio-play-btn');
    const playIcon = document.getElementById('audio-play-icon');
    const backBtn = document.getElementById('audio-back-btn');
    const fwdBtn = document.getElementById('audio-fwd-btn');
    const trackNameEl = document.getElementById('audio-track-name');
    const seekGroupEl = document.getElementById('audio-seek-group');
    const seekSlider = document.getElementById('audio-seek-slider');
    const curTimeEl = document.getElementById('audio-cur-time');
    const durTimeEl = document.getElementById('audio-dur-time');
    const abMarkersEl = document.getElementById('audio-ab-markers');
    const abBtn = document.getElementById('audio-ab-btn');
    const abLabelEl = document.getElementById('audio-ab-label');
    const muteBtn = document.getElementById('audio-mute-btn');
    const muteIcon = document.getElementById('audio-mute-icon');
    const ttsStatusEl = document.getElementById('audio-tts-status');
    const ttsProgressEl = document.getElementById('audio-tts-progress');

    const audioState = {
        rate: 1,
        pointA: null,
        pointB: null,
        useTtsFallback: false,
        ttsPlaying: false,
        ttsIndex: 0
    };

    function formatClock(sec) {
        if (!isFinite(sec) || sec < 0) return '00:00';
        const m = Math.floor(sec / 60).toString().padStart(2, '0');
        const s = Math.floor(sec % 60).toString().padStart(2, '0');
        return `${m}:${s}`;
    }

    function formatShortTime(sec) {
        if (!isFinite(sec) || sec < 0) return '0:00';
        const m = Math.floor(sec / 60);
        const s = Math.floor(sec % 60).toString().padStart(2, '0');
        return `${m}:${s}`;
    }

    function highlightActiveScriptRow(activeIdx) {
        document.querySelectorAll('[data-script-row-idx]').forEach(row => {
            const rIdx = parseInt(row.getAttribute('data-script-row-idx'), 10);
            row.classList.toggle('is-playing-row', activeIdx !== null && rIdx === activeIdx);
        });
    }

    function syncActiveScriptRowFromTime(currentSec) {
        const ex = DATA.byId[currentExerciseId];
        if (!ex || !Array.isArray(ex.tapescript)) return;
        let activeIdx = null;
        for (let i = 0; i < ex.tapescript.length; i++) {
            const tVal = ex.tapescript[i].time;
            if (typeof tVal === 'number' && currentSec + 0.15 >= tVal) {
                activeIdx = i;
            }
        }
        highlightActiveScriptRow(activeIdx);
    }

    function seekAudioToTurn(ex, turnIdx) {
        if (!ex || !Array.isArray(ex.tapescript) || !ex.tapescript[turnIdx]) return;
        const turn = ex.tapescript[turnIdx];

        if (audioState.useTtsFallback || typeof turn.time !== 'number') {
            playTtsFromIndex(ex, turnIdx);
            return;
        }
        if (!audioEl) return;

        const targetSec = Math.max(0, turn.time);
        const doSeekAndPlay = () => {
            try {
                audioEl.currentTime = targetSec;
                audioEl.playbackRate = audioState.rate;
            } catch (e) {}
            if (curTimeEl) curTimeEl.textContent = formatClock(targetSec);
            if (seekSlider) seekSlider.value = targetSec;
            highlightActiveScriptRow(turnIdx);
            const p = audioEl.play();
            if (p && typeof p.catch === 'function') p.catch(() => {});
        };

        if (audioEl.readyState >= 1) {
            doSeekAndPlay();
        } else {
            audioEl.addEventListener('loadedmetadata', doSeekAndPlay, { once: true });
            audioEl.load();
        }
    }

    function stopTtsPlayback() {
        audioState.ttsPlaying = false;
        if ('speechSynthesis' in window) {
            try { window.speechSynthesis.cancel(); } catch (e) {}
        }
        updatePlayIcon(false);
    }

    function stopAllAudio() {
        stopTtsPlayback();
        if (audioEl) {
            try { audioEl.pause(); } catch (e) {}
        }
        updatePlayIcon(false);
    }

    function updatePlayIcon(isPlaying) {
        if (playIcon) {
            playIcon.className = isPlaying ? 'fas fa-pause' : 'fas fa-play';
        }
        if (playBtn) {
            playBtn.classList.toggle('playing', isPlaying);
        }
    }

    function resetAbLoop() {
        audioState.pointA = null;
        audioState.pointB = null;
        if (abBtn) abBtn.classList.remove('active');
        if (abLabelEl) abLabelEl.textContent = 'A-B';
        if (abMarkersEl) abMarkersEl.innerHTML = '';
    }

    function renderAbOverlay() {
        if (!abMarkersEl || !audioEl || !audioEl.duration) return;
        const dur = audioEl.duration;
        if (audioState.pointA !== null && audioState.pointB !== null) {
            const leftPct = (audioState.pointA / dur) * 100;
            const widthPct = Math.max(1, ((audioState.pointB - audioState.pointA) / dur) * 100);
            abMarkersEl.innerHTML = `<div class="il-ab-highlight" style="left:${leftPct}%;width:${widthPct}%;"></div>`;
        } else if (audioState.pointA !== null) {
            const leftPct = (audioState.pointA / dur) * 100;
            abMarkersEl.innerHTML = `<div class="il-ab-highlight" style="left:${leftPct}%;width:2px;"></div>`;
        } else {
            abMarkersEl.innerHTML = '';
        }
    }

    function activateTtsFallbackForExercise(ex) {
        audioState.useTtsFallback = true;
        audioState.ttsIndex = 0;
        audioState.ttsPlaying = false;
        if (seekGroupEl) seekGroupEl.style.display = 'none';
        if (ttsStatusEl) ttsStatusEl.style.display = 'flex';
        if (abBtn) abBtn.style.display = 'none';
        if (ttsProgressEl) {
            ttsProgressEl.textContent = `Sẵn sàng đọc ${ex.tapescript.length} lượt thoại (bấm Play ▶)`;
        }
        updatePlayIcon(false);
    }

    function playTtsFromIndex(ex, idx) {
        if (!('speechSynthesis' in window)) {
            if (ttsProgressEl) ttsProgressEl.textContent = 'Trình duyệt không hỗ trợ Web Speech TTS.';
            return;
        }
        if (!ex || !ex.tapescript || idx >= ex.tapescript.length) {
            audioState.ttsPlaying = false;
            audioState.ttsIndex = 0;
            if (ttsProgressEl) ttsProgressEl.textContent = 'Đã đọc xong toàn bộ hội thoại — bấm Play để nghe lại.';
            updatePlayIcon(false);
            return;
        }

        audioState.ttsPlaying = true;
        audioState.ttsIndex = idx;
        updatePlayIcon(true);
        highlightActiveScriptRow(idx);

        const turn = ex.tapescript[idx];
        if (ttsProgressEl) {
            ttsProgressEl.textContent = `Đang đọc lượt ${idx + 1}/${ex.tapescript.length} (${turn.speaker}): ${turn.en.slice(0, 58)}...`;
        }

        const utter = new SpeechSynthesisUtterance(turn.en);
        utter.lang = 'en-GB';
        utter.rate = audioState.rate;
        utter.pitch = turn.speaker === 'A' ? 0.92 : 1.12;
        const voices = window.speechSynthesis.getVoices();
        const enVoices = voices.filter(v => /^en/i.test(v.lang));
        if (enVoices.length > 0) {
            utter.voice = turn.speaker === 'A' ? enVoices[0] : (enVoices[1] || enVoices[0]);
        }

        utter.onend = () => {
            if (audioState.ttsPlaying && currentExerciseId === ex.id) {
                playTtsFromIndex(ex, idx + 1);
            }
        };
        utter.onerror = () => {
            audioState.ttsPlaying = false;
            updatePlayIcon(false);
        };

        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(utter);
    }

    function loadAudioForExercise(ex) {
        stopAllAudio();
        resetAbLoop();
        audioState.useTtsFallback = false;
        audioState.ttsIndex = 0;

        if (trackNameEl) trackNameEl.textContent = ex.trackLabel;
        if (seekGroupEl) seekGroupEl.style.display = 'flex';
        if (ttsStatusEl) ttsStatusEl.style.display = 'none';
        if (abBtn) abBtn.style.display = 'inline-flex';
        if (curTimeEl) curTimeEl.textContent = '00:00';
        if (durTimeEl) durTimeEl.textContent = ex.duration.includes(':') ? ex.duration : '00:00';
        if (seekSlider) seekSlider.value = 0;

        if (audioEl) {
            audioEl.src = `./${ex.trackFile}`;
            audioEl.playbackRate = audioState.rate;
            audioEl.load();
        }
    }

    if (audioEl) {
        audioEl.addEventListener('loadedmetadata', () => {
            audioState.useTtsFallback = false;
            if (durTimeEl) durTimeEl.textContent = formatClock(audioEl.duration);
            if (seekSlider) {
                seekSlider.max = audioEl.duration || 100;
                seekSlider.value = 0;
            }
        });

        audioEl.addEventListener('timeupdate', () => {
            if (audioState.useTtsFallback) return;
            const t = audioEl.currentTime || 0;
            if (curTimeEl) curTimeEl.textContent = formatClock(t);
            if (seekSlider) seekSlider.value = t;
            syncActiveScriptRowFromTime(t);
            if (audioState.pointA !== null && audioState.pointB !== null && t >= audioState.pointB) {
                audioEl.currentTime = audioState.pointA;
            }
            liveSync.notifyAudio(false);
        });

        audioEl.addEventListener('play', () => { updatePlayIcon(true); liveSync.notifyAudio(true); });
        audioEl.addEventListener('pause', () => { updatePlayIcon(false); liveSync.notifyAudio(true); });
        audioEl.addEventListener('seeked', () => { liveSync.notifyAudio(true); });
        audioEl.addEventListener('ended', () => {
            if (audioState.pointA !== null && audioState.pointB !== null) {
                audioEl.currentTime = audioState.pointA;
                audioEl.play().catch(() => {});
            } else {
                updatePlayIcon(false);
                liveSync.notifyAudio(true);
            }
        });

        audioEl.addEventListener('error', () => {
            const ex = DATA.byId[currentExerciseId];
            if (ex) activateTtsFallbackForExercise(ex);
        });
    }

    if (playBtn) {
        playBtn.addEventListener('click', () => {
            const ex = DATA.byId[currentExerciseId];
            if (!ex) return;
            if (audioState.useTtsFallback) {
                if (audioState.ttsPlaying) {
                    stopTtsPlayback();
                } else {
                    playTtsFromIndex(ex, audioState.ttsIndex || 0);
                }
                return;
            }
            if (audioEl.paused) {
                audioEl.playbackRate = audioState.rate;
                audioEl.play().catch(() => {
                    activateTtsFallbackForExercise(ex);
                    playTtsFromIndex(ex, 0);
                });
            } else {
                audioEl.pause();
            }
        });
    }

    if (backBtn) {
        backBtn.addEventListener('click', () => {
            const ex = DATA.byId[currentExerciseId];
            if (audioState.useTtsFallback) {
                const nextIdx = Math.max(0, audioState.ttsIndex - 1);
                if (ex) playTtsFromIndex(ex, nextIdx);
                return;
            }
            if (audioEl) audioEl.currentTime = Math.max(0, (audioEl.currentTime || 0) - 5);
        });
    }

    if (fwdBtn) {
        fwdBtn.addEventListener('click', () => {
            const ex = DATA.byId[currentExerciseId];
            if (audioState.useTtsFallback) {
                const nextIdx = Math.min((ex ? ex.tapescript.length - 1 : 0), audioState.ttsIndex + 1);
                if (ex) playTtsFromIndex(ex, nextIdx);
                return;
            }
            if (audioEl && audioEl.duration) {
                audioEl.currentTime = Math.min(audioEl.duration, (audioEl.currentTime || 0) + 5);
            }
        });
    }

    if (seekSlider) {
        seekSlider.addEventListener('input', () => {
            if (!audioState.useTtsFallback && audioEl) {
                audioEl.currentTime = parseFloat(seekSlider.value) || 0;
            }
        });
    }

    if (abBtn) {
        abBtn.addEventListener('click', () => {
            if (audioState.useTtsFallback || !audioEl || !audioEl.duration) return;
            if (audioState.pointA === null) {
                audioState.pointA = audioEl.currentTime || 0;
                abBtn.classList.add('active');
                if (abLabelEl) abLabelEl.textContent = `A: ${formatClock(audioState.pointA)}`;
                renderAbOverlay();
            } else if (audioState.pointB === null) {
                const b = audioEl.currentTime || 0;
                if (b <= audioState.pointA + 0.5) {
                    resetAbLoop();
                    return;
                }
                audioState.pointB = b;
                if (abLabelEl) abLabelEl.textContent = `${formatClock(audioState.pointA)}–${formatClock(audioState.pointB)}`;
                renderAbOverlay();
                audioEl.currentTime = audioState.pointA;
            } else {
                resetAbLoop();
            }
        });
    }

    const SPEED_STEPS = [0.75, 0.9, 1, 1.15, 1.25];
    const audioSpeedBtn = document.getElementById('audio-speed-btn');
    const audioSpeedLabel = document.getElementById('audio-speed-label');
    if (audioSpeedBtn) {
        audioSpeedBtn.addEventListener('click', () => {
            const curIdx = SPEED_STEPS.indexOf(audioState.rate);
            const nextRate = SPEED_STEPS[(curIdx + 1) % SPEED_STEPS.length];
            audioState.rate = nextRate;
            if (audioEl) audioEl.playbackRate = nextRate;
            if (audioSpeedLabel) audioSpeedLabel.textContent = `${nextRate.toFixed(nextRate % 1 === 0 ? 1 : 2).replace(/0$/, '')}x`;
            audioSpeedBtn.classList.toggle('active', nextRate !== 1);
        });
    }

    if (muteBtn && audioEl) {
        muteBtn.addEventListener('click', () => {
            audioEl.muted = !audioEl.muted;
            if (muteIcon) muteIcon.className = audioEl.muted ? 'fas fa-volume-mute' : 'fas fa-volume-up';
        });
    }

    // Spacebar Play/Pause shortcut inside Listening Studio (when not typing)
    document.addEventListener('keydown', (e) => {
        const studioTab = document.getElementById('listening-studio');
        if (!studioTab || !studioTab.classList.contains('active')) return;
        const tag = (document.activeElement && document.activeElement.tagName) || '';
        if (['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON'].includes(tag)) return;
        if (e.code === 'Space') {
            e.preventDefault();
            if (playBtn) playBtn.click();
        }
    });

    // ========================================================================
    // 4. SPLIT RESIZER, COUNTDOWN TIMER, FONT SIZE & HIGHLIGHT PEN
    // ========================================================================
    function attachSplitResizer(resizerEl, workspaceEl, minPct, maxPct) {
        if (!resizerEl || !workspaceEl) return;
        let rafId = null;
        let latestX = 0;

        const applyWidth = () => {
            rafId = null;
            const rect = workspaceEl.getBoundingClientRect();
            if (rect.width <= 0) return;
            let pct = ((latestX - rect.left) / rect.width) * 100;
            pct = Math.max(minPct, Math.min(maxPct, pct));
            workspaceEl.style.setProperty('--left-pane-width', `${pct.toFixed(1)}%`);
        };

        const onMouseMove = (e) => {
            latestX = e.clientX;
            if (!rafId) rafId = requestAnimationFrame(applyWidth);
        };

        const onMouseUp = () => {
            window.removeEventListener('mousemove', onMouseMove);
            window.removeEventListener('mouseup', onMouseUp);
            if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
            resizerEl.classList.remove('dragging');
            document.body.style.cursor = '';
            document.body.style.userSelect = '';
        };

        resizerEl.addEventListener('mousedown', (e) => {
            e.preventDefault();
            resizerEl.classList.add('dragging');
            document.body.style.cursor = 'col-resize';
            document.body.style.userSelect = 'none';
            window.addEventListener('mousemove', onMouseMove);
            window.addEventListener('mouseup', onMouseUp);
        });
    }

    attachSplitResizer(
        document.getElementById('listening-split-resizer'),
        document.getElementById('listening-split-workspace'),
        28,
        70
    );

    // Countdown Timer
    const timerBtn = document.getElementById('studio-timer-btn');
    const timerDisplay = document.getElementById('studio-timer-display');
    let timerSeconds = 300;
    let timerDefaultSeconds = 300;
    let timerInterval = null;

    function renderTimerDisplay() {
        if (!timerDisplay) return;
        const m = Math.floor(timerSeconds / 60).toString().padStart(2, '0');
        const s = (timerSeconds % 60).toString().padStart(2, '0');
        timerDisplay.textContent = `${m}:${s}`;
    }

    function resetStudioTimer(defaultSec) {
        if (timerInterval) {
            clearInterval(timerInterval);
            timerInterval = null;
        }
        timerDefaultSeconds = defaultSec || 300;
        timerSeconds = timerDefaultSeconds;
        if (timerBtn) timerBtn.classList.remove('running', 'warning');
        renderTimerDisplay();
    }

    if (timerBtn) {
        timerBtn.addEventListener('click', () => {
            if (timerInterval) {
                clearInterval(timerInterval);
                timerInterval = null;
                timerBtn.classList.remove('running');
                return;
            }
            if (timerSeconds <= 0) {
                timerSeconds = timerDefaultSeconds;
                timerBtn.classList.remove('warning');
            }
            timerBtn.classList.add('running');
            timerInterval = setInterval(() => {
                if (timerSeconds > 0) {
                    timerSeconds--;
                    renderTimerDisplay();
                    if (timerSeconds <= 60) {
                        timerBtn.classList.remove('running');
                        timerBtn.classList.add('warning');
                    }
                } else {
                    clearInterval(timerInterval);
                    timerInterval = null;
                    if (timerDisplay) timerDisplay.textContent = 'Hết giờ!';
                }
            }, 1000);
        });
    }

    // Worksheet Body Container
    const wsBodyEl = document.getElementById('ws-body-container');
    function applyWsFontSize() {}

    // Highlight Pen Tool (matches VSTEP Writing)
    const highlightBtn = document.getElementById('btn-highlight-toggle');
    if (highlightBtn) {
        highlightBtn.addEventListener('click', () => {
            isHighlightModeActive = !isHighlightModeActive;
            highlightBtn.classList.toggle('active', isHighlightModeActive);
            document.body.classList.toggle('highlight-mode-active', isHighlightModeActive);
        });
    }

    document.addEventListener('mouseup', () => {
        if (!isHighlightModeActive) return;
        const sel = window.getSelection();
        if (!sel || sel.isCollapsed || !sel.rangeCount) return;
        const range = sel.getRangeAt(0);
        const container = range.commonAncestorContainer.nodeType === 1
            ? range.commonAncestorContainer
            : range.commonAncestorContainer.parentNode;
        if (!container || (!container.closest('#ws-body-container') && !container.closest('#left-pane-script'))) {
            return;
        }
        try {
            const mark = document.createElement('mark');
            mark.className = 'custom-highlight';
            range.surroundContents(mark);
            sel.removeAllRanges();
        } catch (e) {}
    });

    document.addEventListener('click', (e) => {
        if (!isHighlightModeActive) return;
        const mark = e.target.closest('mark.custom-highlight');
        if (mark && mark.parentNode) {
            const parent = mark.parentNode;
            while (mark.firstChild) parent.insertBefore(mark.firstChild, mark);
            parent.removeChild(mark);
            parent.normalize();
        }
    });

    // ========================================================================
    // 5. NAVIGATION, SIDEBAR & FOCUS LESSON MODE
    // ========================================================================
    const appLayout = document.getElementById('main-app-layout');
    const tabContents = document.querySelectorAll('.tab-content');
    const sidebarCollapseBtn = document.getElementById('ej-sidebar-collapse-btn');
    const mobileMenuBtn = document.getElementById('ej-mobile-menu-btn');
    const sidebarBackdrop = document.getElementById('ej-sidebar-backdrop');
    const focusNavGroup = document.getElementById('ej-focus-nav-group');
    const topbarBackBtn = document.getElementById('topbar-back-btn');
    const topbarBackText = document.getElementById('topbar-back-text');
    const brandTagEl = document.getElementById('topbar-brand-tag');
    const brandTitleEl = document.getElementById('topbar-brand-title');
    const contextDividerEl = document.getElementById('topbar-context-divider');
    const contextLabelEl = document.getElementById('topbar-context-label');

    const DASHBOARD_SIDEBAR_VIEWS = new Set([
        'home-dashboard',
        'listening-hub',
        'speaking-hub',
        'section1-hub',
        'section2-hub',
        'my-submissions',
        'vocab-bank'
    ]);

    const VIEW_META = {
        'home-dashboard': { mode: 'home', label: '', parent: null },
        'listening-hub': { mode: 'listening', label: 'Kỹ năng Listening - Unit Three', parent: 'home-dashboard' },
        'speaking-hub': { mode: 'speaking', label: 'Kỹ năng Speaking - Part 1', parent: 'home-dashboard' },
        'section1-hub': { mode: 'sec1', label: 'Phần 1 - Tình huống Đời sống', parent: 'listening-hub' },
        'section2-hub': { mode: 'sec2', label: 'Phần 2 - Văn hóa & Học thuật', parent: 'listening-hub' },
        'my-submissions': { mode: 'home', label: 'Lịch sử bài đã nộp', parent: 'home-dashboard' },
        'vocab-bank': { mode: 'listening', label: 'Kho Từ vựng Survival English', parent: 'listening-hub' },
        'ly-thuyet': { mode: 'sec1', label: 'Chiến thuật Nghe & Mục lục 15 Bài', parent: 'listening-hub' },
        'listening-studio': { mode: 'studio', label: '', parent: 'section1-hub' },
        'speaking-studio': { mode: 'speaking-studio', label: '', parent: 'speaking-hub' }
    };

    const LISTENING_VIEWS = new Set(['listening-hub', 'section1-hub', 'section2-hub', 'ly-thuyet', 'vocab-bank', 'listening-studio']);
    const SPEAKING_VIEWS = new Set(['speaking-hub', 'speaking-studio']);
    let currentActiveViewId = 'home-dashboard';

    function setSidebarAccordionState(cardId, expanded) {
        const cardEl = document.getElementById(cardId);
        if (!cardEl) return;
        cardEl.classList.toggle('collapsed', !expanded);
        const toggleBtn = document.querySelector(`[data-sb-toggle="${cardId}"]`);
        if (toggleBtn) toggleBtn.setAttribute('aria-expanded', expanded ? 'true' : 'false');
    }

    function updateSidebarProgressForActiveSkill() {
        const subs = Object.values(authState.submissionsByExId || {}).filter(s => s && s.is_submitted);
        const totalEx = EXERCISES.length || 15;
        const spStats = SPEAKING && typeof SPEAKING.getStats === 'function'
            ? SPEAKING.getStats()
            : { totalTopics: 10, totalQuestions: 30, submittedCount: 0, vocabCount: 0 };

        const labelEl = document.getElementById('sb-progress-label');
        const ratioEl = document.getElementById('sb-progress-ratio');
        const fillEl = document.getElementById('sb-progress-fill');

        if (LISTENING_VIEWS.has(currentActiveViewId)) {
            const pct = totalEx > 0 ? Math.min(100, Math.round((subs.length / totalEx) * 100)) : 0;
            if (labelEl) labelEl.textContent = 'Tiến độ Listening';
            if (ratioEl) ratioEl.textContent = `${subs.length}/${totalEx} bài`;
            if (fillEl) fillEl.style.width = `${pct}%`;
        } else if (SPEAKING_VIEWS.has(currentActiveViewId)) {
            const pct = spStats.totalQuestions > 0 ? Math.min(100, Math.round((spStats.submittedCount / spStats.totalQuestions) * 100)) : 0;
            if (labelEl) labelEl.textContent = 'Tiến độ Speaking';
            if (ratioEl) ratioEl.textContent = `${spStats.submittedCount}/${spStats.totalQuestions} câu`;
            if (fillEl) fillEl.style.width = `${pct}%`;
        } else {
            const totalCombined = totalEx + spStats.totalQuestions;
            const doneCombined = subs.length + spStats.submittedCount;
            const pct = totalCombined > 0 ? Math.min(100, Math.round((doneCombined / totalCombined) * 100)) : 0;
            if (labelEl) labelEl.textContent = 'Listening | Speaking';
            if (ratioEl) ratioEl.textContent = `${subs.length}/${totalEx} | ${spStats.submittedCount}/${spStats.totalQuestions}`;
            if (fillEl) fillEl.style.width = `${pct}%`;
        }
    }

    function syncSidebarSkillAccordion(viewId) {
        currentActiveViewId = viewId || 'home-dashboard';
        const isListening = LISTENING_VIEWS.has(viewId);
        const isSpeaking = SPEAKING_VIEWS.has(viewId);

        const sidebarEl = document.getElementById('ej-sidebar');
        if (sidebarEl) {
            sidebarEl.classList.add('is-listening-sidebar');
            sidebarEl.classList.toggle('is-speaking-sidebar', isSpeaking);
        }

        document.querySelectorAll('[data-sb-skill="listening"]').forEach(el => {
            el.style.display = isSpeaking ? 'none' : '';
        });
        document.querySelectorAll('[data-sb-skill="speaking"]').forEach(el => {
            el.style.display = isListening ? 'none' : '';
        });

        if (isListening) {
            setSidebarAccordionState('sb-card-listening', true);
            setSidebarAccordionState('sb-card-speaking', false);
        } else if (isSpeaking) {
            setSidebarAccordionState('sb-card-speaking', true);
            setSidebarAccordionState('sb-card-listening', false);
        } else if (viewId === 'home-dashboard') {
            setSidebarAccordionState('sb-card-listening', false);
            setSidebarAccordionState('sb-card-speaking', false);
        }

        updateSidebarProgressForActiveSkill();
    }

    const viewHistory = ['home-dashboard'];

    function closeMobileSidebar() {
        if (appLayout) appLayout.classList.remove('mobile-sidebar-open');
    }

    try {
        if (appLayout && localStorage.getItem('ielts_listen_sidebar_collapsed') === '1') {
            appLayout.classList.add('sidebar-collapsed');
        }
    } catch (e) {}

    if (sidebarCollapseBtn && appLayout) {
        sidebarCollapseBtn.addEventListener('click', () => {
            const collapsed = appLayout.classList.toggle('sidebar-collapsed');
            try { localStorage.setItem('ielts_listen_sidebar_collapsed', collapsed ? '1' : '0'); } catch (e) {}
        });
    }

    if (mobileMenuBtn && appLayout) {
        mobileMenuBtn.addEventListener('click', () => appLayout.classList.toggle('mobile-sidebar-open'));
    }
    if (sidebarBackdrop) sidebarBackdrop.addEventListener('click', closeMobileSidebar);

    document.querySelectorAll('[data-sb-toggle]').forEach(toggleBtn => {
        toggleBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const cardEl = document.getElementById(toggleBtn.getAttribute('data-sb-toggle'));
            if (!cardEl) return;
            const collapsed = cardEl.classList.toggle('collapsed');
            toggleBtn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
        });
    });

    function updateTopbarForView(viewId) {
        const meta = VIEW_META[viewId] || VIEW_META['home-dashboard'];
        const isDashboardView = DASHBOARD_SIDEBAR_VIEWS.has(viewId);
        const isSplitView = viewId === 'listening-studio' || viewId === 'speaking-studio';

        if (appLayout) {
            appLayout.classList.toggle('focus-lesson-mode', !isDashboardView);
            appLayout.classList.toggle('split-tab-active', isSplitView);
        }
        if (focusNavGroup) focusNavGroup.style.display = isDashboardView ? 'none' : 'flex';

        document.querySelectorAll('.ej-sb-item[data-sb-view]').forEach(item => {
            const sbView = item.getAttribute('data-sb-view');
            let isAct = sbView === viewId;
            if (sbView === 'listening-hub' && (viewId === 'section1-hub' || viewId === 'section2-hub' || viewId === 'ly-thuyet' || viewId === 'listening-studio')) {
                isAct = true;
            }
            if (sbView === 'speaking-hub' && viewId === 'speaking-studio') {
                isAct = true;
            }
            item.classList.toggle('active', isAct);
        });

        const brandIconEl = document.getElementById('topbar-brand-icon');
        const brandBadgeEl = document.getElementById('topbar-brand-badge');
        const ex = DATA.byId[currentExerciseId];
        const spMeta = SPEAKING && typeof SPEAKING.getCurrentStudioMeta === 'function' ? SPEAKING.getCurrentStudioMeta() : null;

        if (brandBadgeEl) {
            brandBadgeEl.classList.toggle('is-speaking-badge', viewId === 'speaking-studio' || SPEAKING_VIEWS.has(viewId));
        }
        if (topbarBackBtn) {
            topbarBackBtn.classList.toggle('is-speaking-back', viewId === 'speaking-studio' || SPEAKING_VIEWS.has(viewId));
        }

        const accVocabLs = document.getElementById('topbar-acc-vocab-ls');
        const accVocabSp = document.getElementById('topbar-acc-vocab-sp');
        if (accVocabLs) accVocabLs.style.display = SPEAKING_VIEWS.has(viewId) ? 'none' : 'flex';
        if (accVocabSp) accVocabSp.style.display = LISTENING_VIEWS.has(viewId) ? 'none' : 'flex';

        if (brandTagEl && brandTitleEl) {
            if (viewId === 'speaking-studio' && spMeta) {
                brandTagEl.textContent = `SPEAKING PART 1 - ĐỀ ${spMeta.topicNumber}`;
                brandTitleEl.textContent = spMeta.topicTitle;
                if (brandIconEl) brandIconEl.className = 'fas fa-microphone-alt';
            } else if (viewId === 'listening-studio' && ex) {
                brandTagEl.textContent = 'KỸ NĂNG LISTENING';
                brandTitleEl.textContent = ex.title;
                if (brandIconEl) brandIconEl.className = 'fas fa-headphones-alt';
            } else {
                brandTagEl.textContent = 'KỸ NĂNG LISTENING';
                brandTitleEl.textContent = 'Survival English';
                if (brandIconEl) brandIconEl.className = 'fas fa-headphones-alt';
            }
        }

        const contextText = viewId === 'speaking-studio' && spMeta
            ? `Câu ${spMeta.questionNum}/${spMeta.totalQuestions} — ${spMeta.topicTitleVi}`
            : viewId === 'listening-studio' && ex
                ? `${ex.ieltsPart} (${ex.shortType})`
                : meta.label;

        if (contextDividerEl && contextLabelEl) {
            const showContext = !isDashboardView && Boolean(contextText);
            contextDividerEl.style.display = showContext ? 'inline-block' : 'none';
            contextLabelEl.style.display = showContext ? 'inline-block' : 'none';
            contextLabelEl.textContent = showContext ? contextText : '';
        }

        if (topbarBackBtn) {
            topbarBackBtn.style.display = isDashboardView ? 'none' : 'inline-flex';
            if (topbarBackText) {
                if (viewId === 'speaking-studio') {
                    topbarBackText.textContent = 'Danh sách Speaking';
                } else if (viewId === 'listening-studio' && ex) {
                    topbarBackText.textContent = ex.sectionGroup === 'section2' ? 'Phần 2 - Văn hóa' : 'Phần 1 - Đời sống';
                } else {
                    const prevView = viewHistory.length > 1
                        ? viewHistory[viewHistory.length - 2]
                        : 'listening-hub';
                    if (prevView === 'section1-hub') topbarBackText.textContent = 'Phần 1 - Đời sống';
                    else if (prevView === 'section2-hub') topbarBackText.textContent = 'Phần 2 - Văn hóa';
                    else if (prevView === 'listening-hub') topbarBackText.textContent = 'Kỹ năng Listening';
                    else if (prevView === 'speaking-hub') topbarBackText.textContent = 'Kỹ năng Speaking';
                    else if (prevView === 'my-submissions') topbarBackText.textContent = 'Lịch sử bài nộp';
                    else if (prevView === 'home-dashboard') topbarBackText.textContent = 'Tổng quan';
                    else topbarBackText.textContent = 'Quay lại';
                }
            }
        }
    }

    function navigateToView(targetView, options = {}) {
        if (!targetView) return;
        const { fromBack = false } = options;
        closeMobileSidebar();

        if (targetView !== 'listening-studio') {
            stopAllAudio();
            liveSync.setStudioActive(false);
        } else {
            liveSync.setStudioActive(true);
        }
        if (targetView !== 'speaking-studio' && SPEAKING) {
            SPEAKING.setStudioActive(false);
        }

        if (!fromBack) {
            if (targetView === 'home-dashboard') {
                viewHistory.length = 0;
                viewHistory.push('home-dashboard');
            } else if (viewHistory[viewHistory.length - 1] !== targetView) {
                viewHistory.push(targetView);
            }
        }

        syncSidebarSkillAccordion(targetView);
        updateTopbarForView(targetView);

        tabContents.forEach(tc => tc.classList.remove('active'));
        const activeEl = document.getElementById(targetView);
        if (activeEl) activeEl.classList.add('active');

        if (targetView === 'speaking-hub' && SPEAKING) SPEAKING.renderSpeakingHub();
        if (targetView === 'my-submissions') renderMySubmissionsView();
        if (targetView === 'vocab-bank') renderVocabBankGrid();

        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function openExercise(exId, opts = {}) {
        const ex = DATA.byId[exId];
        if (!ex) return;
        currentExerciseId = ex.id;
        currentLeftTab = opts.leftTab || 'pre';
        renderExerciseStudio(ex);
        navigateToView('listening-studio');
        liveSync.onOpenExercise();
        markFeedbackAsSeen(ex.id);
    }

    function goBackView() {
        const curView = viewHistory[viewHistory.length - 1];
        if (curView === 'speaking-studio') {
            viewHistory.length = 0;
            viewHistory.push('home-dashboard', 'speaking-hub');
            navigateToView('speaking-hub', { fromBack: true });
            return;
        }
        if (curView === 'listening-studio') {
            const prevView = viewHistory.length > 1 ? viewHistory[viewHistory.length - 2] : 'listening-hub';
            const targetHub = (prevView === 'section1-hub' || prevView === 'section2-hub' || prevView === 'listening-hub')
                ? prevView
                : 'listening-hub';
            viewHistory.length = 0;
            viewHistory.push('home-dashboard', 'listening-hub');
            if (targetHub !== 'listening-hub') viewHistory.push(targetHub);
            navigateToView(targetHub, { fromBack: true });
            return;
        }
        if (viewHistory.length > 1) {
            viewHistory.pop();
            navigateToView(viewHistory[viewHistory.length - 1], { fromBack: true });
            return;
        }
        navigateToView('home-dashboard', { fromBack: true });
    }

    if (topbarBackBtn) topbarBackBtn.addEventListener('click', goBackView);

    document.addEventListener('click', (e) => {
        const openViewBtn = e.target.closest('[data-open-view]');
        if (openViewBtn) {
            navigateToView(openViewBtn.getAttribute('data-open-view'));
            return;
        }
        const openExBtn = e.target.closest('[data-open-exercise]');
        if (openExBtn) {
            openExercise(openExBtn.getAttribute('data-open-exercise'));
        }
    });

    // Helper to normalize Vietnamese text for Vocabulary Bank filtering
    function normalizeSearchText(str) {
        return String(str || '')
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/đ/g, 'd');
    }

    // ========================================================================
    // 6. POPULATE SIDEBAR, HUB GRIDS, OVERVIEW TABLE & VOCABULARY BANK
    // ========================================================================
    function buildStaticAndDynamicCatalogs() {
        const sbSec1 = document.getElementById('sb-list-sec1');
        const sbSec2 = document.getElementById('sb-list-sec2');
        const exSelect = document.getElementById('studio-ex-select');
        const vocabFilterEx = document.getElementById('vocab-filter-ex');
        const overviewTbody = document.getElementById('theory-track-overview-tbody');

        if (sbSec1) {
            sbSec1.innerHTML = EXERCISES.filter(e => e.sectionGroup === 'section1').map(ex => `
                <button type="button" class="vs-sb-lesson-btn" data-open-exercise="${ex.id}" data-sb-lesson-id="${ex.id}">
                    <span class="vs-sb-num">${esc(ex.num)}</span>
                    <span class="vs-sb-topic-text">${esc(ex.title)}</span>
                </button>
            `).join('');
        }

        if (sbSec2) {
            sbSec2.innerHTML = EXERCISES.filter(e => e.sectionGroup === 'section2').map(ex => `
                <button type="button" class="vs-sb-lesson-btn" data-open-exercise="${ex.id}" data-sb-lesson-id="${ex.id}">
                    <span class="vs-sb-num">${esc(ex.num)}</span>
                    <span class="vs-sb-topic-text">${esc(ex.title)}</span>
                </button>
            `).join('');
        }

        if (exSelect) {
            exSelect.innerHTML = EXERCISES.map(ex => `
                <option value="${ex.id}">${esc(ex.title)}</option>
            `).join('');
            exSelect.onchange = () => openExercise(exSelect.value);
        }

        if (vocabFilterEx) {
            vocabFilterEx.innerHTML = `<option value="all">Tất cả 15 bài nghe</option>` + EXERCISES.map(ex => `
                <option value="${ex.id}">${esc(ex.title)}</option>
            `).join('');
        }

        if (overviewTbody) {
            overviewTbody.innerHTML = EXERCISES.map(ex => `
                <tr>
                    <td>
                        <div style="font-weight:800;color:#18181B;">${esc(ex.title)}</div>
                        <div style="font-size:12px;color:#71717A;">${esc(ex.titleVi)}</div>
                    </td>
                    <td><span class="class-badge-pill">${esc(ex.ieltsPart)}</span></td>
                    <td>${esc(ex.questionType)}</td>
                    <td>
                        <button type="button" class="draft-mini-btn" data-open-exercise="${ex.id}">
                            Vào nghe →
                        </button>
                    </td>
                </tr>
            `).join('');
        }

        renderHubCards();
    }

    let listeningPartFilter = 'all';
    let listeningStatusFilter = 'all';

    function getExerciseProgressState(ex) {
        const sub = getCloudSub(ex.id);
        if (sub && sub.is_submitted) return 'done';
        const draft = loadDraftAnswers(ex.id);
        if (draft && countAnswered(ex, draft) > 0) return 'in_progress';
        return 'todo';
    }

    function renderExerciseCardHtml(ex) {
        const sub = getCloudSub(ex.id);
        const state = getExerciseProgressState(ex);
        const partLabel = ex.sectionGroup === 'section2' ? 'PART 2' : 'PART 1';

        let statusHtml = `<span class="tej-status-pill is-todo">Chưa làm</span>`;
        let ctaHtml = `<span>LÀM BÀI</span> <i class="fas fa-arrow-right"></i>`;

        if (state === 'done' && sub) {
            statusHtml = `<span class="tej-status-pill is-done">✓ ĐÃ LÀM</span>`;
            ctaHtml = `<i class="fas fa-redo-alt" style="font-size:11px;"></i> <span>LÀM LẠI</span> <i class="fas fa-arrow-right"></i>`;
        } else if (state === 'in_progress') {
            statusHtml = `<span class="tej-status-pill is-draft">ĐANG LÀM DỞ</span>`;
            ctaHtml = `<i class="fas fa-redo-alt" style="font-size:11px;"></i> <span>LÀM TIẾP</span> <i class="fas fa-arrow-right"></i>`;
        }

        return `
            <button type="button" class="tej-lesson-card" data-open-exercise="${ex.id}">
                <div class="tej-card-top">
                    <span class="tej-card-icon-box"><i class="fas ${ex.icon || 'fa-headphones'}"></i></span>
                    <div class="tej-card-badges">
                        <span class="tej-card-type-pill">${esc(ex.shortType)}</span>
                    </div>
                </div>
                <h3 class="tej-card-title">${esc(ex.title)}</h3>
                <p class="tej-card-desc">${esc(ex.titleVi)} · ${ex.wordBank.length} từ vựng IPA &amp; Tapescript song ngữ.</p>
                <div class="tej-card-meta-row">
                    <span class="tej-card-meta-left">${ex.questions.length} câu · ${esc(ex.duration)}</span>
                    <span class="tej-card-part-tag">${partLabel}</span>
                </div>
                <div class="tej-card-footer">
                    ${statusHtml}
                    <span class="tej-card-cta">${ctaHtml}</span>
                </div>
            </button>
        `;
    }

    function renderHubCards() {
        const catalogEl = document.getElementById('tej-listening-catalog');
        const sec1Grid = document.getElementById('section1-cards-grid');
        const sec2Grid = document.getElementById('section2-cards-grid');

        const matchesStatus = (ex) => {
            if (listeningStatusFilter === 'all') return true;
            return getExerciseProgressState(ex) === listeningStatusFilter;
        };

        const sec1All = EXERCISES.filter(e => e.sectionGroup === 'section1');
        const sec2All = EXERCISES.filter(e => e.sectionGroup === 'section2');

        const countAllEl = document.getElementById('tej-count-all');
        const countSec1El = document.getElementById('tej-count-sec1');
        const countSec2El = document.getElementById('tej-count-sec2');
        if (countAllEl) countAllEl.textContent = String(EXERCISES.length);
        if (countSec1El) countSec1El.textContent = String(sec1All.length);
        if (countSec2El) countSec2El.textContent = String(sec2All.length);

        if (catalogEl) {
            const sectionsMeta = [
                {
                    key: 'section1',
                    heading: 'PART 1: EVERYDAY CONVERSATIONS & SURVIVAL',
                    desc: 'Hội thoại trong đời sống hằng ngày: khám bệnh, mua sắm, nhà hàng, nhận phòng khách sạn, lễ hội và bản đồ khuôn viên trường.',
                    items: sec1All.filter(matchesStatus),
                    allItems: sec1All
                },
                {
                    key: 'section2',
                    heading: 'PART 2: CULTURE, MEDIA & ACADEMIC',
                    desc: 'Bài nghe mở rộng về văn hóa, nội quy nhà trọ, bản tin thời sự, du lịch Anh Quốc, phát thanh truyền hình BBC/IBA và thể thao.',
                    items: sec2All.filter(matchesStatus),
                    allItems: sec2All
                }
            ].filter(sec => listeningPartFilter === 'all' || listeningPartFilter === sec.key);

            const renderedBlocks = sectionsMeta
                .filter(sec => sec.items.length > 0)
                .map(sec => {
                    const doneCnt = sec.allItems.filter(e => getExerciseProgressState(e) === 'done').length;
                    const draftCnt = sec.allItems.filter(e => getExerciseProgressState(e) === 'in_progress').length;
                    const metaBits = [`${sec.items.length} bài`];
                    if (doneCnt > 0) metaBits.push(`đã làm ${doneCnt}`);
                    if (draftCnt > 0) metaBits.push(`đang làm ${draftCnt}`);

                    return `
                        <section class="tej-section-block">
                            <div class="tej-section-head">
                                <div class="tej-section-head-main">
                                    <div>
                                        <h2 class="tej-section-heading">${sec.heading}</h2>
                                        <p class="tej-section-desc">${sec.desc}</p>
                                    </div>
                                    <span class="tej-section-count">${metaBits.join(' · ')}</span>
                                </div>
                            </div>
                            <div class="tej-cards-grid">
                                ${sec.items.map(renderExerciseCardHtml).join('')}
                            </div>
                        </section>
                    `;
                }).join('');

            catalogEl.innerHTML = renderedBlocks || `
                <div class="tej-empty-state">
                    Không có bài nghe nào khớp bộ lọc trạng thái hiện tại. Hãy đổi sang <strong>Mọi trạng thái</strong> để xem toàn bộ ${EXERCISES.length} bài nghe.
                </div>
            `;
        }

        if (sec1Grid) {
            const theoryCard = `
                <button type="button" class="tej-lesson-card" data-open-view="ly-thuyet">
                    <div class="tej-card-top">
                        <span class="tej-card-icon-box is-yellow"><i class="fas fa-compass"></i></span>
                        <div class="tej-card-badges">
                            <span class="tej-card-type-pill is-accent">Nền tảng</span>
                        </div>
                    </div>
                    <h3 class="tej-card-title">Listening Strategy &amp; Overview</h3>
                    <p class="tej-card-desc">Chiến thuật nghe 3 bước Pre–While–Post, 7 dạng câu hỏi trọng tâm và quy tắc tránh bẫy đổi ý.</p>
                    <div class="tej-card-meta-row">
                        <span class="tej-card-meta-left">3 bước chuẩn · 7 dạng bài</span>
                        <span class="tej-card-part-tag">GUIDE</span>
                    </div>
                    <div class="tej-card-footer">
                        <span class="tej-status-pill is-todo">Lý thuyết</span>
                        <span class="tej-card-cta"><span>XEM NGAY</span> <i class="fas fa-arrow-right"></i></span>
                    </div>
                </button>
            `;
            sec1Grid.innerHTML = theoryCard + sec1All.map(renderExerciseCardHtml).join('');
            const sec1HubCount = document.getElementById('sec1-hub-count');
            if (sec1HubCount) sec1HubCount.textContent = `${sec1All.length} bài nghe`;
        }

        if (sec2Grid) {
            sec2Grid.innerHTML = sec2All.map(renderExerciseCardHtml).join('');
            const sec2HubCount = document.getElementById('sec2-hub-count');
            if (sec2HubCount) sec2HubCount.textContent = `${sec2All.length} bài nghe`;
        }
    }

    document.querySelectorAll('[data-tej-part]').forEach(btn => {
        btn.addEventListener('click', () => {
            listeningPartFilter = btn.getAttribute('data-tej-part') || 'all';
            document.querySelectorAll('[data-tej-part]').forEach(b => b.classList.toggle('active', b === btn));
            renderHubCards();
        });
    });

    const tejStatusFilterEl = document.getElementById('tej-status-filter');
    if (tejStatusFilterEl) {
        tejStatusFilterEl.addEventListener('change', () => {
            listeningStatusFilter = tejStatusFilterEl.value || 'all';
            renderHubCards();
        });
    }

    // Vocabulary Bank
    const ALL_VOCAB = [];
    EXERCISES.forEach(ex => {
        const seen = new Set();
        ex.wordBank.forEach(w => {
            const key = w.word.toLowerCase();
            seen.add(key);
            ALL_VOCAB.push({ exId: ex.id, exNum: ex.num, exTitle: ex.title, word: w.word, ipa: w.ipa, pos: 'Word Bank', vi: w.vi });
        });
        (ex.scriptVocab || []).forEach(w => {
            const key = w.word.toLowerCase();
            if (!seen.has(key)) {
                ALL_VOCAB.push({ exId: ex.id, exNum: ex.num, exTitle: ex.title, word: w.word, ipa: '', pos: w.pos || 'Script', vi: w.vi });
            }
        });
    });

    const sbVocabCountEl = document.getElementById('sb-vocab-count');
    if (sbVocabCountEl) sbVocabCountEl.textContent = String(ALL_VOCAB.length);

    let vocabHideVi = false;
    function renderVocabBankGrid() {
        const gridEl = document.getElementById('vocab-bank-grid');
        const labelEl = document.getElementById('vocab-bank-count-label');
        const searchInp = document.getElementById('vocab-search-input');
        const filterSel = document.getElementById('vocab-filter-ex');
        if (!gridEl) return;

        const q = normalizeSearchText(searchInp ? searchInp.value : '').trim();
        const exFilter = filterSel ? filterSel.value : 'all';

        const filtered = ALL_VOCAB.filter(v => {
            if (exFilter !== 'all' && v.exId !== exFilter) return false;
            if (!q) return true;
            return normalizeSearchText(`${v.word} ${v.vi} ex ${v.exNum} ${v.exTitle}`).includes(q);
        });

        if (labelEl) labelEl.textContent = `Đang hiển thị ${filtered.length} / ${ALL_VOCAB.length} từ vựng`;
        gridEl.classList.toggle('hide-vi', vocabHideVi);

        if (filtered.length === 0) {
            gridEl.innerHTML = `<div class="ej-history-empty" style="grid-column:1/-1;">Không có từ vựng nào khớp bộ lọc.</div>`;
            return;
        }

        gridEl.innerHTML = filtered.map((v, i) => `
            <div class="il-vocab-card" data-vc-word="${esc(v.word)}" data-vc-idx="${i}">
                <div class="il-vc-top">
                    <span class="il-vc-ex-tag">${esc(v.exTitle)}</span>
                    <i class="fas fa-volume-up" style="color:#52525B;font-size:13px;"></i>
                </div>
                <div class="il-vc-word">${esc(v.word)}</div>
                ${v.ipa ? `<div class="il-vc-ipa">${esc(v.ipa)}</div>` : ''}
                <div class="il-vc-vi">${esc(v.vi)}</div>
            </div>
        `).join('');

        gridEl.querySelectorAll('.il-vocab-card').forEach(card => {
            card.onclick = () => {
                speakEnglish(card.getAttribute('data-vc-word'));
                if (vocabHideVi) card.classList.toggle('revealed');
            };
        });
    }

    const vocabSearchInp = document.getElementById('vocab-search-input');
    const vocabFilterSel = document.getElementById('vocab-filter-ex');
    const btnToggleHideVi = document.getElementById('btn-toggle-hide-vi');
    if (vocabSearchInp) vocabSearchInp.oninput = renderVocabBankGrid;
    if (vocabFilterSel) vocabFilterSel.onchange = renderVocabBankGrid;
    if (btnToggleHideVi) {
        btnToggleHideVi.onclick = () => {
            vocabHideVi = !vocabHideVi;
            btnToggleHideVi.classList.toggle('active', vocabHideVi);
            btnToggleHideVi.innerHTML = vocabHideVi
                ? `<i class="far fa-eye"></i><span>Đang ẩn nghĩa (Bấm thẻ để lật)</span>`
                : `<i class="far fa-eye-slash"></i><span>Chế độ ôn tập: Ẩn nghĩa</span>`;
            renderVocabBankGrid();
        };
    }

    // ========================================================================
    // 7. STUDIO ACCORDIONS (WORD BANK, TAPESCRIPT, ANSWER KEY & TIPS)
    // ========================================================================
    function setWordbankOpen(open) {
        const card = document.getElementById('tej-wordbank-accordion');
        const trigger = document.getElementById('tej-wordbank-trigger');
        const body = document.getElementById('tej-wordbank-body');
        const topBtn = document.getElementById('btn-toggle-wordbank');
        if (card) card.classList.toggle('is-open', open);
        if (trigger) trigger.setAttribute('aria-expanded', open ? 'true' : 'false');
        if (body) body.style.display = open ? 'block' : 'none';
        if (topBtn) topBtn.classList.toggle('active', open);
    }

    function setTranscriptOpen(open) {
        const isOpen = open !== false;
        const card = document.getElementById('tej-transcript-accordion');
        const body = document.getElementById('tej-transcript-body');
        const trigger = document.getElementById('tej-transcript-trigger');
        if (card) card.classList.toggle('is-open', isOpen);
        if (body) body.style.display = isOpen ? 'block' : 'none';
        if (trigger) trigger.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    }

    const wbTrigger = document.getElementById('tej-wordbank-trigger');
    const wbTopBtn = document.getElementById('btn-toggle-wordbank');
    const trTrigger = document.getElementById('tej-transcript-trigger');
    const tipsTrigger = document.getElementById('tej-tips-trigger');

    if (wbTrigger) {
        wbTrigger.addEventListener('click', () => {
            const card = document.getElementById('tej-wordbank-accordion');
            setWordbankOpen(!(card && card.classList.contains('is-open')));
        });
    }
    if (wbTopBtn) {
        wbTopBtn.addEventListener('click', () => {
            const card = document.getElementById('tej-wordbank-accordion');
            const nextOpen = !(card && card.classList.contains('is-open'));
            setWordbankOpen(nextOpen);
            if (nextOpen && card) card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        });
    }
    if (trTrigger) {
        trTrigger.addEventListener('click', () => {
            const card = document.getElementById('tej-transcript-accordion');
            setTranscriptOpen(!(card && card.classList.contains('is-open')));
        });
    }
    if (tipsTrigger) {
        tipsTrigger.addEventListener('click', () => {
            const wrap = document.getElementById('tej-tips-accordion');
            const body = document.getElementById('left-pane-tips');
            if (!wrap || !body) return;
            const willCollapse = !wrap.classList.contains('is-collapsed');
            wrap.classList.toggle('is-collapsed', willCollapse);
            tipsTrigger.setAttribute('aria-expanded', willCollapse ? 'false' : 'true');
            body.style.display = willCollapse ? 'none' : 'block';
        });
    }

    function switchLeftTab(tabKey) {
        const normalized = tabKey === 'key' ? 'key' : 'script';
        currentLeftTab = normalized;
        document.querySelectorAll('[data-left-tab]').forEach(btn => {
            btn.classList.toggle('active', btn.getAttribute('data-left-tab') === normalized);
        });
        const scriptEl = document.getElementById('left-pane-script');
        const keyEl = document.getElementById('left-pane-key');
        if (scriptEl) scriptEl.style.display = normalized === 'script' ? 'block' : 'none';
        if (keyEl) keyEl.style.display = normalized === 'key' ? 'block' : 'none';
    }

    document.querySelectorAll('[data-left-tab]').forEach(btn => {
        btn.addEventListener('click', () => switchLeftTab(btn.getAttribute('data-left-tab')));
    });

    function decorateScriptText(enText, scriptVocab, evidenceList) {
        let html = esc(enText);

        // Highlight Answer Evidence when "Hiện dẫn chứng đáp án" is toggled on
        const evidenceTokens = [];
        if (Array.isArray(evidenceList) && evidenceList.length > 0) {
            evidenceList.forEach(ev => {
                if (!ev) return;
                const safeEv = esc(ev);
                const re = new RegExp(safeEv.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
                html = html.replace(re, (m) => {
                    const idx = evidenceTokens.length;
                    evidenceTokens.push(`<span class="il-evidence-mark">${m}</span>`);
                    return `__EV_TOK_${idx}__`;
                });
            });
        }

        evidenceTokens.forEach((tokHtml, idx) => {
            html = html.replace(`__EV_TOK_${idx}__`, tokHtml);
        });

        return html;
    }

    function renderLeftPanes(ex) {
        const sub = getCloudSub(ex.id);
        const isSubmitted = Boolean(sub && sub.is_submitted);
        const canViewSolutions = isSubmitted || authState.isTeacher;

        // Update lock indicator & evidence toggle in Transcript header
        const trTitleEl = document.getElementById('tej-transcript-title');
        const trHeadActionsEl = document.getElementById('tej-transcript-head-actions');
        const scriptUnlocked = canViewSolutions && (isSubmitted || unlockedScriptSet.has(ex.id));
        const showEv = showEvidenceSet.has(ex.id);

        if (trTitleEl) {
            trTitleEl.innerHTML = canViewSolutions
                ? 'Tapescript'
                : '<i class="fas fa-lock" style="font-size:11px;margin-right:5px;color:#71717A;"></i>Tapescript';
        }
        if (trHeadActionsEl) {
            if (scriptUnlocked) {
                trHeadActionsEl.innerHTML = `
                    <button type="button" class="draft-mini-btn ${showEv ? 'active' : ''}" id="btn-toggle-evidence" style="${showEv ? 'background:#18181B;border-color:#18181B;color:#FFFFFF;' : ''}">
                        ${showEv ? 'Đang hiện dẫn chứng' : 'Hiện dẫn chứng đáp án'}
                    </button>
                `;
                const btnEv = document.getElementById('btn-toggle-evidence');
                if (btnEv) btnEv.onclick = () => {
                    if (showEvidenceSet.has(ex.id)) showEvidenceSet.delete(ex.id);
                    else showEvidenceSet.add(ex.id);
                    renderLeftPanes(ex);
                };
            } else if (!canViewSolutions) {
                trHeadActionsEl.innerHTML = `<span class="tej-acc-hint" id="tej-transcript-hint">Mở khóa sau khi nộp bài ở khung bên trái</span>`;
            } else {
                trHeadActionsEl.innerHTML = '';
            }
        }

        // --- PRE-LISTENING WORD BANK (Accordion #left-pane-pre) ---
        const preEl = document.getElementById('left-pane-pre');
        if (preEl) {
            preEl.innerHTML = `
                <div class="il-wordbank-chips">
                    ${ex.wordBank.map(w => `
                        <button type="button" class="il-wb-chip" data-speak-word="${esc(w.word)}">
                            <i class="fas fa-volume-up il-wb-speak"></i>
                            <span class="il-wb-word">${esc(w.word)}</span>
                            <span class="il-wb-ipa">${esc(w.ipa)}</span>
                            <span class="il-wb-vi">- ${esc(w.vi)}</span>
                        </button>
                    `).join('')}
                </div>
            `;

            preEl.querySelectorAll('[data-speak-word]').forEach(btn => {
                btn.onclick = () => speakEnglish(btn.getAttribute('data-speak-word'));
            });
        }

        // --- WARM AMBER STRATEGY & TIPS CARD (#left-pane-tips) ---
        const tipsTitleEl = document.getElementById('tej-tips-type-title');
        const tipsBodyEl = document.getElementById('left-pane-tips');
        if (tipsTitleEl) tipsTitleEl.textContent = ex.questionType || ex.shortType;
        if (tipsBodyEl) {
            tipsBodyEl.innerHTML = `
                <ul>
                    ${(ex.tips || []).map(t => `<li>${esc(t)}</li>`).join('')}
                </ul>
            `;
        }

        // --- TAB 2: TAPESCRIPT & UNDERLINED VOCABULARY ---
        const scriptEl = document.getElementById('left-pane-script');
        if (scriptEl) {
            const unlocked = canViewSolutions && (isSubmitted || unlockedScriptSet.has(ex.id));
            const showAllVi = showAllViSet.has(ex.id);
            const showEv = showEvidenceSet.has(ex.id);

            if (!canViewSolutions) {
                scriptEl.innerHTML = `
                    <div class="il-script-guard">
                        <div style="font-size:28px;margin-bottom:8px;">🔒</div>
                        <h3>Lời thoại (Tapescript) đang bị khóa</h3>
                        <p>Để đảm bảo hiệu quả luyện nghe, bạn cần hoàn thành phiếu bài tập ở khung bên trái và bấm <strong>Nộp bài</strong> trước khi xem Tapescript và dẫn chứng đáp án.</p>
                    </div>
                `;
            } else if (!unlocked) {
                scriptEl.innerHTML = `
                    <div class="il-script-guard">
                        <div style="font-size:28px;margin-bottom:8px;">👨‍🏫</div>
                        <h3>Chế độ Giáo viên - Mở xem Tapescript</h3>
                        <p>Học viên chỉ xem được Tapescript sau khi nộp bài. Tài khoản Giáo viên có thể mở xem trước bất cứ lúc nào.</p>
                        <button type="button" class="nb-back-btn" id="btn-unlock-script">
                            <i class="fas fa-eye"></i> Mở xem Tapescript
                        </button>
                    </div>
                `;
                const btn = document.getElementById('btn-unlock-script');
                if (btn) btn.onclick = () => { unlockedScriptSet.add(ex.id); renderLeftPanes(ex); };
            } else {
                const splitScriptSentences = (text) => {
                    const raw = String(text || '').trim();
                    if (!raw) return [];
                    const protectedText = raw.replace(/\b(Mr|Mrs|Ms|Dr|Prof|St|No|vs|etc|e\.g|i\.e|a\.m|p\.m|U\.K|U\.S)\./gi, (m) => m.replace(/\./g, '__DOT__'));
                    const parts = protectedText
                        .split(/(?<=[.!?…])\s+(?=[A-ZÀ-Ỹ0-9"'“‘(\[])/)
                        .map(s => s.replace(/__DOT__/g, '.').trim())
                        .filter(Boolean);
                    return parts.length > 0 ? parts : [raw];
                };

                const renderTurnSentencesHtml = (turn) => {
                    const enSents = splitScriptSentences(turn.en);
                    const viSents = splitScriptSentences(turn.vi);
                    const pairs = (enSents.length > 1 && enSents.length === viSents.length)
                        ? enSents.map((en, i) => ({ en, vi: viSents[i] }))
                        : [{ en: turn.en, vi: turn.vi }];

                    return pairs.map(pair => `
                        <span class="tej-script-sent" data-sent-toggle="1" title="Bấm để hiện/ẩn nghĩa tiếng Việt"><span class="tej-script-en">${decorateScriptText(pair.en, ex.scriptVocab, turn.evidence)}</span><span class="tej-script-vi"> ${esc(pair.vi)}</span></span>
                    `).join(' ');
                };

                const uniqueSpeakers = new Set(ex.tapescript.map(t => String(t.speaker || '').trim()));
                const isGenericMonologue = uniqueSpeakers.size === 1 && uniqueSpeakers.has('Speaker');

                const passageHtml = ex.tapescript.map((turn, idx) => {
                    const spk = String(turn.speaker || '').trim();
                    const isSectionHeader = !isGenericMonologue && (spk.length > 22 || /^CONVERSATION\s+\d+/i.test(spk));
                    const timeText = typeof turn.time === 'number' ? formatShortTime(turn.time) : `#${idx + 1}`;
                    const timeBtn = `<button type="button" class="tej-script-time-btn" data-seek-turn="${idx}" title="Bấm để tua file nghe tới đoạn này"><span class="tej-play-tri" aria-hidden="true">▷</span><span>${esc(timeText)}</span></button>`;

                    if (isGenericMonologue) {
                        return `<div class="tej-script-row" data-script-row-idx="${idx}">${timeBtn}<div class="tej-script-text-cell">${renderTurnSentencesHtml(turn)}</div></div>`;
                    }
                    if (isSectionHeader) {
                        return `<div class="tej-script-subhead">${esc(spk)}</div><div class="tej-script-row" data-script-row-idx="${idx}">${timeBtn}<div class="tej-script-text-cell">${renderTurnSentencesHtml(turn)}</div></div>`;
                    }
                    return `<div class="tej-script-row" data-script-row-idx="${idx}">${timeBtn}<div class="tej-script-text-cell"><strong class="tej-script-speaker">${esc(spk)}:</strong> ${renderTurnSentencesHtml(turn)}</div></div>`;
                }).join('');

                scriptEl.innerHTML = `
                    <p style="font-size:12px;color:#71717A;margin-bottom:10px;">
                        💡 Bấm <strong>▷ mốc thời gian</strong> để tua file nghe tới đúng câu đó · Bấm trực tiếp vào câu để hiện nghĩa tiếng Việt <span style="color:#991B1B;">màu đỏ đậm</span> kế bên.
                    </p>

                    <div class="tej-script-passage ${showEv ? 'il-show-evidence' : ''}">
                        ${passageHtml}
                    </div>
                `;

                scriptEl.querySelectorAll('[data-seek-turn]').forEach(btn => {
                    btn.onclick = (e) => {
                        e.stopPropagation();
                        const idx = parseInt(btn.getAttribute('data-seek-turn'), 10);
                        if (!isNaN(idx)) seekAudioToTurn(ex, idx);
                    };
                });

                scriptEl.querySelectorAll('[data-sent-toggle]').forEach(sent => {
                    sent.onclick = () => {
                        sent.classList.toggle('is-translated');
                    };
                });
            }
        }

        // --- TAB 3: ANSWER KEY & EXPLANATIONS ---
        const keyEl = document.getElementById('left-pane-key');
        if (keyEl) {
            const unlocked = canViewSolutions && (isSubmitted || unlockedKeySet.has(ex.id));
            if (!canViewSolutions) {
                keyEl.innerHTML = `
                    <div class="il-script-guard">
                        <div style="font-size:28px;margin-bottom:8px;">🔒</div>
                        <h3>Đáp án đối chiếu (Answer Key) đang bị khóa</h3>
                        <p>Bạn cần hoàn thành phiếu bài tập ở khung bên phải và bấm <strong>Kiểm tra &amp; Nộp bài</strong> thì hệ thống mới mở khóa đáp án chuẩn và lời giải chi tiết từng câu.</p>
                        <button type="button" class="nb-back-btn" id="btn-back-to-pre-from-key">
                            <i class="fas fa-arrow-left"></i> Quay lại Từ vựng &amp; Mẹo
                        </button>
                    </div>
                `;
                const btnBack = document.getElementById('btn-back-to-pre-from-key');
                if (btnBack) btnBack.onclick = () => { setTranscriptOpen(false); setWordbankOpen(true); };
            } else if (!unlocked) {
                keyEl.innerHTML = `
                    <div class="il-script-guard">
                        <div style="font-size:28px;margin-bottom:8px;">👨‍🏫</div>
                        <h3>Chế độ Giáo viên - Mở xem Đáp án</h3>
                        <p>Học viên chỉ xem được đáp án sau khi nộp bài. Tài khoản Giáo viên có thể mở xem trước bất cứ lúc nào.</p>
                        <button type="button" class="nb-back-btn" id="btn-unlock-key">
                            <i class="fas fa-key"></i> Mở xem Đáp án ngay
                        </button>
                    </div>
                `;
                const btn = document.getElementById('btn-unlock-key');
                if (btn) btn.onclick = () => { unlockedKeySet.add(ex.id); renderLeftPanes(ex); };
            } else {
                keyEl.innerHTML = `
                    <div class="il-card-box">
                        <div class="il-card-box-head">
                            <span class="il-card-box-title"><i class="fas fa-check-double" style="color:#2563EB;"></i> Answer Key &amp; Giải thích</span>
                            <span class="il-card-box-sub">${ex.questions.length} mục chấm điểm</span>
                        </div>
                        <div class="ej-table-wrap">
                            <table class="ej-vocab-table">
                                <thead>
                                    <tr>
                                        <th style="width:96px;">Câu</th>
                                        <th style="width:165px;">Đáp án chuẩn</th>
                                        <th>Giải thích / Dẫn chứng</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${ex.questions.map(q => `
                                        <tr>
                                            <td style="font-family:'JetBrains Mono',monospace;font-weight:800;">${esc(q.label)}</td>
                                            <td style="font-weight:800;color:#1D4ED8;">${esc(q.answerDisplay)}</td>
                                            <td style="font-size:13px;color:#3F3F46;">${esc(q.explanation || '')}</td>
                                        </tr>
                                    `).join('')}
                                </tbody>
                            </table>
                        </div>
                    </div>
                `;
            }
        }
    }

    // ========================================================================
    // 8. RIGHT PANE INTERACTIVE WORKSHEET RENDERER (ALL 15 EXERCISES)
    // ========================================================================
    function expandBlanksInHtml(templateHtml, answersObj) {
        return templateHtml.replace(/\{\{([a-zA-Z0-9_-]+)\}\}/g, (_, qId) => {
            const val = (answersObj && answersObj[qId]) || '';
            const badgeText = qId.replace(/[ab]$/, '');
            return `<span class="il-blank-wrap" data-blank-wrap="${qId}"><span class="il-q-badge">${badgeText}</span><input type="text" class="il-blank-input" data-q-input="${qId}" value="${esc(val)}" autocomplete="off" spellcheck="false" aria-label="Câu ${qId}" /><span class="il-inline-correction" data-q-corr="${qId}" style="display:none;"></span></span>`;
        });
    }

    function renderCampusMapSvg(answersObj) {
        const pickedLetters = new Set(Object.values(answersObj || {}).map(v => String(v || '').trim().toUpperCase()).filter(Boolean));
        const slot = (letter, x, y, w, h, lx, ly) => {
            const isPicked = pickedLetters.has(letter);
            return `
                <g class="il-map-slot ${isPicked ? 'picked' : ''}" data-map-letter="${letter}">
                    <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#FFFFFF" stroke="#18181B" stroke-width="1.8" rx="3"/>
                    <text x="${lx}" y="${ly}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="13" font-weight="800" fill="#1D4ED8">${letter}</text>
                </g>
            `;
        };

        return `
            <svg class="il-map-svg" viewBox="0 0 430 340" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="University Campus Map">
                <!-- Outer Campus Boundary -->
                <rect x="6" y="6" width="418" height="328" fill="#FAFAFA" stroke="#18181B" stroke-width="2" rx="4"/>

                <!-- Top Row: I, Library, J -->
                ${slot('I', 20, 18, 66, 30, 53, 38)}
                <rect x="108" y="18" width="102" height="30" fill="#F4F1EA" stroke="#18181B" stroke-width="1.8" rx="3"/>
                <text x="159" y="38" text-anchor="middle" font-family="Be Vietnam Pro, sans-serif" font-size="12" font-weight="700" fill="#18181B">Library</text>
                ${slot('J', 230, 18, 66, 30, 263, 38)}

                <!-- Left Recreation Centre Block (D, E, F) -->
                <rect x="20" y="62" width="66" height="144" fill="#F4F4F5" stroke="#18181B" stroke-width="1.8" rx="4"/>
                ${slot('D', 33, 72, 40, 26, 53, 90)}
                ${slot('E', 33, 104, 40, 26, 53, 122)}
                ${slot('F', 33, 136, 40, 26, 53, 154)}
                <text x="53" y="180" text-anchor="middle" font-family="Be Vietnam Pro, sans-serif" font-size="10.5" font-weight="700" fill="#18181B">Recreation</text>
                <text x="53" y="194" text-anchor="middle" font-family="Be Vietnam Pro, sans-serif" font-size="10.5" font-weight="700" fill="#18181B">Centre</text>

                <!-- Bottom Left: A -->
                ${slot('A', 20, 226, 46, 86, 43, 274)}

                <!-- Center Sports Centre Box -->
                <rect x="108" y="62" width="166" height="140" fill="#F4F4F5" stroke="#18181B" stroke-width="1.8" rx="4"/>
                ${slot('G', 118, 70, 44, 34, 140, 92)}
                <!-- Swimming Pool -->
                <ellipse cx="144" cy="144" rx="28" ry="24" fill="#DBEAFE" stroke="#18181B" stroke-width="1.6"/>
                <text x="144" y="141" text-anchor="middle" font-family="Be Vietnam Pro, sans-serif" font-size="9.5" font-weight="700" fill="#18181B">Swimming</text>
                <text x="144" y="153" text-anchor="middle" font-family="Be Vietnam Pro, sans-serif" font-size="9.5" font-weight="700" fill="#18181B">Pool</text>
                <!-- Playground Oval -->
                <ellipse cx="228" cy="92" rx="32" ry="22" fill="#DCFCE7" stroke="#18181B" stroke-width="1.6"/>
                <text x="228" y="95" text-anchor="middle" font-family="Be Vietnam Pro, sans-serif" font-size="9" font-weight="700" fill="#166534">Playground</text>
                <!-- H -->
                ${slot('H', 206, 124, 42, 62, 227, 160)}
                <text x="148" y="191" text-anchor="middle" font-family="Be Vietnam Pro, sans-serif" font-size="10.5" font-weight="700" fill="#18181B">Sports Centre</text>

                <!-- Gymnasium & Students Union -->
                <rect x="116" y="216" width="102" height="36" fill="#F4F1EA" stroke="#18181B" stroke-width="1.8" rx="3"/>
                <text x="167" y="238" text-anchor="middle" font-family="Be Vietnam Pro, sans-serif" font-size="11.5" font-weight="700" fill="#18181B">Gymnasium</text>

                <rect x="128" y="270" width="90" height="34" fill="#F4F1EA" stroke="#18181B" stroke-width="1.8" rx="3"/>
                <text x="173" y="291" text-anchor="middle" font-family="Be Vietnam Pro, sans-serif" font-size="11" font-weight="700" fill="#18181B">Students Union</text>

                <!-- Entrance Label -->
                <rect x="138" y="314" width="76" height="18" fill="#FFE55C" stroke="#18181B" stroke-width="1.5" rx="3"/>
                <text x="176" y="327" text-anchor="middle" font-family="Be Vietnam Pro, sans-serif" font-size="10.5" font-weight="800" fill="#18181B">Entrance</text>

                <!-- Right Column: K, Cinema, C, B -->
                ${slot('K', 340, 26, 62, 58, 371, 60)}
                <rect x="340" y="102" width="62" height="72" fill="#F4F1EA" stroke="#18181B" stroke-width="1.8" rx="3"/>
                <text x="371" y="142" text-anchor="middle" font-family="Be Vietnam Pro, sans-serif" font-size="11.5" font-weight="700" fill="#18181B">Cinema</text>
                ${slot('C', 360, 192, 32, 50, 376, 222)}
                ${slot('B', 364, 258, 30, 52, 379, 289)}
            </svg>
        `;
    }

    function renderWorksheetBody(ex, answersObj) {
        const ws = ex.worksheet;
        if (!ws) return '';

        if (ws.kind === 'cloze') {
            return ws.blocks.map(b => `<p class="il-cloze-para">${expandBlanksInHtml(b.html, answersObj)}</p>`).join('');
        }

        if (ws.kind === 'sentences') {
            return `
                <div class="il-sentences-list">
                    ${ws.items.map(it => `
                        <div class="il-sentence-row">
                            <span class="il-sentence-num">${it.num}.</span>
                            <div>${expandBlanksInHtml(it.html, answersObj)}</div>
                        </div>
                    `).join('')}
                </div>
            `;
        }

        if (ws.kind === 'form-grid') {
            return `
                <div class="il-form-grid">
                    ${ws.fields.map(f => `
                        <div class="il-form-item">
                            <label for="ws-form-${f.id}">${esc(f.label)}:</label>
                            <input type="text" id="ws-form-${f.id}" class="il-blank-input" data-q-input="${f.id}" value="${esc(answersObj[f.id] || '')}" placeholder="${esc(f.placeholder || '')}" autocomplete="off" />
                            <span class="il-inline-correction" data-q-corr="${f.id}" style="display:none;"></span>
                        </div>
                    `).join('')}
                </div>
            `;
        }

        if (ws.kind === 'menu-matrix') {
            const ticks = answersObj.ticks || {};
            return `
                <div class="il-ws-table-wrap">
                    <table class="il-ws-table">
                        <thead>
                            <tr>
                                <th colspan="2">Dinner Menu</th>
                                <th style="text-align:center;">Wife</th>
                                <th style="text-align:center;">Husband</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${ws.categories.map(cat => cat.items.map((item, idx) => {
                                const wKey = `wife-${item}`;
                                const hKey = `husband-${item}`;
                                return `
                                    <tr>
                                        ${idx === 0 ? `<td class="il-cat-cell" rowspan="${cat.items.length}">${esc(cat.name)}</td>` : ''}
                                        <td>${esc(item)}</td>
                                        <td class="il-check-cell">
                                            <button type="button" class="il-tick-btn ${ticks[wKey] ? 'checked' : ''}" data-menu-tick="${esc(wKey)}" aria-label="Wife ${esc(item)}">${ticks[wKey] ? '✓' : ''}</button>
                                        </td>
                                        <td class="il-check-cell">
                                            <button type="button" class="il-tick-btn ${ticks[hKey] ? 'checked' : ''}" data-menu-tick="${esc(hKey)}" aria-label="Husband ${esc(item)}">${ticks[hKey] ? '✓' : ''}</button>
                                        </td>
                                    </tr>
                                `;
                            }).join('')).join('')}
                        </tbody>
                    </table>
                </div>
            `;
        }

        if (ws.kind === 'campus-map') {
            return `
                <div class="il-map-layout">
                    <div class="il-map-box">
                        <div style="font-size:12px;font-weight:700;color:#52525B;margin-bottom:8px;">
                            🗺️ Bấm trực tiếp chữ cái <strong>A–K</strong> trên bản đồ để điền nhanh vào câu đang chọn!
                        </div>
                        <div id="campus-map-svg-wrap">${renderCampusMapSvg(answersObj)}</div>
                    </div>
                    <div class="il-map-answers">
                        <div style="font-family:'JetBrains Mono',monospace;font-size:12px;font-weight:800;color:#18181B;letter-spacing:0.06em;">WRITE THE LETTERS (A–K)</div>
                        ${ws.places.map(p => `
                            <div class="il-map-ans-row ${activeMapTargetId === p.id ? 'active-target' : ''}" data-map-row="${p.id}">
                                <span style="font-weight:700;font-size:14px;">${p.num}. ${esc(p.name)}</span>
                                <div style="display:flex;align-items:center;gap:6px;">
                                    <input type="text" maxlength="1" class="il-blank-input il-map-letter-input" data-q-input="${p.id}" value="${esc(answersObj[p.id] || '')}" placeholder="?" autocomplete="off" />
                                    <span class="il-inline-correction" data-q-corr="${p.id}" style="display:none;"></span>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>
            `;
        }

        if (ws.kind === 'landlady-table') {
            return `
                <div class="il-ws-table-wrap">
                    <table class="il-ws-table">
                        <thead>
                            <tr>
                                <th style="width:28%;">Items</th>
                                <th style="width:20%;text-align:center;">Not allowed</th>
                                <th>Allowed under certain conditions</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td style="font-weight:700;">${esc(ws.exampleRow.item)}</td>
                                <td style="text-align:center;color:#A1A1AA;">—</td>
                                <td style="color:#B45309;font-weight:700;font-style:italic;">${esc(ws.exampleRow.condition)} <span style="font-size:11px;color:#71717A;">(Ví dụ)</span></td>
                            </tr>
                            ${ws.rows.map(r => {
                                const val = answersObj[r.id] || '';
                                const isDisallowed = val === 'not_allowed';
                                const textVal = isDisallowed ? '' : val;
                                return `
                                    <tr>
                                        <td style="font-weight:700;">${esc(r.item)}</td>
                                        <td style="text-align:center;">
                                            <button type="button" class="il-cross-btn ${isDisallowed ? 'active' : ''}" data-ll-cross="${r.id}">
                                                ${isDisallowed ? '✗ Not allowed' : 'Đánh dấu ✗'}
                                            </button>
                                        </td>
                                        <td>
                                            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                                                <input type="text" class="il-blank-input" style="flex:1;min-width:170px;" data-ll-text="${r.id}" value="${esc(textVal)}" placeholder="${isDisallowed ? 'Đã chọn: Không cho phép (✗)' : esc(r.placeholder || 'Nhập điều kiện nếu được phép...')}" ${isDisallowed ? 'disabled' : ''} autocomplete="off" />
                                                <span class="il-inline-correction" data-q-corr="${r.id}" style="display:none;"></span>
                                            </div>
                                        </td>
                                    </tr>
                                `;
                            }).join('')}
                        </tbody>
                    </table>
                </div>
            `;
        }

        if (ws.kind === 'news-mixed') {
            const picked = Array.isArray(answersObj.headlines) ? answersObj.headlines : [];
            return `
                <div class="il-ws-subhead">Question 1</div>
                <p style="font-size:13.5px;color:#52525B;margin-bottom:8px;">${esc(ws.headlinesTitle)}</p>
                <div class="il-ws-table-wrap" style="margin-bottom:16px;">
                    ${ws.headlines.map(h => {
                        const sel = picked.includes(h.key);
                        return `
                            <div class="il-pick-row ${sel ? 'selected' : ''}" data-headline-key="${h.key}">
                                <span><strong>${h.key}.</strong> ${esc(h.text)}</span>
                                <span class="il-tick-btn ${sel ? 'checked' : ''}">${sel ? '✓' : ''}</span>
                            </div>
                        `;
                    }).join('')}
                </div>
                <div style="margin-bottom:14px;">
                    <span class="il-inline-correction" data-q-corr="1" style="display:none;"></span>
                </div>

                <div class="il-ws-subhead">Questions 2–14</div>
                <p style="font-size:13.5px;color:#52525B;margin-bottom:10px;">${esc(ws.clozeTitle)}</p>
                ${ws.blocks.map(b => `<p class="il-cloze-para">${expandBlanksInHtml(b.html, answersObj)}</p>`).join('')}
            `;
        }

        if (ws.kind === 'mcq-cloze') {
            return `
                <div class="il-ws-subhead">Questions 1–3</div>
                <p style="font-size:13.5px;color:#52525B;margin-bottom:10px;">${esc(ws.mcqTitle)}</p>
                ${ws.mcqs.map(m => `
                    <div class="il-mcq-card" data-mcq-id="${m.id}">
                        <div class="il-mcq-q">${m.num}. ${esc(m.question)} <span class="il-inline-correction" data-q-corr="${m.id}" style="display:none;margin-left:6px;"></span></div>
                        <div class="il-mcq-opts">
                            ${m.options.map(opt => {
                                const isSel = String(answersObj[m.id] || '').toUpperCase() === opt.key;
                                return `
                                    <button type="button" class="il-mcq-opt ${isSel ? 'selected' : ''}" data-mcq-pick="${m.id}" data-mcq-val="${opt.key}">
                                        <span class="il-mcq-key">${opt.key}</span>
                                        <span>${esc(opt.text)}</span>
                                    </button>
                                `;
                            }).join('')}
                        </div>
                    </div>
                `).join('')}

                <div class="il-ws-subhead">Questions 4–12</div>
                <p style="font-size:13.5px;color:#52525B;margin-bottom:10px;">${esc(ws.clozeTitle)}</p>
                ${ws.blocks.map(b => `<p class="il-cloze-para">${expandBlanksInHtml(b.html, answersObj)}</p>`).join('')}
            `;
        }

        if (ws.kind === 'notes-and-table') {
            return `
                ${ws.notesBlocks.map(b => `<p class="il-cloze-para">${expandBlanksInHtml(b.html, answersObj)}</p>`).join('')}
                <div class="il-ws-subhead">${esc(ws.tableTitle)}</div>
                <div class="il-ws-table-wrap">
                    <table class="il-ws-table">
                        <thead>
                            <tr>${ws.headers.map(h => `<th>${esc(h)}</th>`).join('')}</tr>
                        </thead>
                        <tbody>
                            ${ws.rows.map(row => `<tr>${row.map(cell => `<td>${expandBlanksInHtml(cell, answersObj)}</td>`).join('')}</tr>`).join('')}
                        </tbody>
                    </table>
                </div>
            `;
        }

        if (ws.kind === 'tv-radio-mixed') {
            return `
                <div class="il-cloze-para">
                    ${ws.introBlocks.map(b => `<div style="margin-bottom:6px;">${expandBlanksInHtml(b.html, answersObj)}</div>`).join('')}
                </div>
                <div class="il-ws-table-wrap" style="margin:14px 0;">
                    <table class="il-ws-table">
                        <thead>
                            <tr>${ws.tableHeaders.map(h => `<th>${esc(h)}</th>`).join('')}</tr>
                        </thead>
                        <tbody>
                            ${ws.tableRows.map(row => `<tr>${row.map(cell => `<td>${expandBlanksInHtml(cell, answersObj)}</td>`).join('')}</tr>`).join('')}
                        </tbody>
                    </table>
                </div>
                <div class="il-sentences-list">
                    ${ws.sentences.map(s => `
                        <div class="il-sentence-row">
                            <span class="il-sentence-num">${s.num}.</span>
                            <div>${expandBlanksInHtml(s.html, answersObj)}</div>
                        </div>
                    `).join('')}
                </div>
            `;
        }

        if (ws.kind === 'sports-mixed') {
            return `
                <div class="il-ws-subhead">Questions 1–10</div>
                <p style="font-size:13.5px;color:#52525B;margin-bottom:8px;">${esc(ws.tableTitle)}</p>
                <div class="il-ws-table-wrap" style="margin-bottom:18px;">
                    <table class="il-ws-table">
                        <thead>
                            <tr>${ws.headers.map(h => `<th>${esc(h)}</th>`).join('')}</tr>
                        </thead>
                        <tbody>
                            ${ws.rows.map(row => `<tr>${row.map(cell => `<td>${expandBlanksInHtml(cell, answersObj)}</td>`).join('')}</tr>`).join('')}
                        </tbody>
                    </table>
                </div>

                <div class="il-ws-subhead">Questions 11–16</div>
                <p style="font-size:13.5px;color:#52525B;margin-bottom:10px;">${esc(ws.tfTitle)}</p>
                ${ws.statements.map(st => {
                    const cur = String(answersObj[st.id] || '').toUpperCase();
                    return `
                        <div class="il-tf-row" data-tf-id="${st.id}">
                            <span><strong>${st.num}.</strong> ${esc(st.text)} <span class="il-inline-correction" data-q-corr="${st.id}" style="display:none;margin-left:6px;"></span></span>
                            <div class="il-tf-btns">
                                <button type="button" class="il-tf-btn ${cur === 'T' ? 'selected' : ''}" data-tf-pick="${st.id}" data-tf-val="T">T</button>
                                <button type="button" class="il-tf-btn ${cur === 'F' ? 'selected' : ''}" data-tf-pick="${st.id}" data-tf-val="F">F</button>
                            </div>
                        </div>
                    `;
                }).join('')}
            `;
        }

        return '';
    }

    function collectAnswersFromDom(ex) {
        const answers = {};
        if (!wsBodyEl || !ex) return answers;

        wsBodyEl.querySelectorAll('[data-q-input]').forEach(inp => {
            answers[inp.getAttribute('data-q-input')] = inp.value;
        });

        if (ex.worksheet.kind === 'menu-matrix') {
            const ticks = {};
            wsBodyEl.querySelectorAll('[data-menu-tick].checked').forEach(btn => {
                ticks[btn.getAttribute('data-menu-tick')] = true;
            });
            answers.ticks = ticks;
        }

        if (ex.worksheet.kind === 'landlady-table') {
            ex.worksheet.rows.forEach(r => {
                const crossBtn = wsBodyEl.querySelector(`[data-ll-cross="${r.id}"]`);
                const textInp = wsBodyEl.querySelector(`[data-ll-text="${r.id}"]`);
                if (crossBtn && crossBtn.classList.contains('active')) {
                    answers[r.id] = 'not_allowed';
                } else if (textInp) {
                    answers[r.id] = textInp.value;
                }
            });
        }

        if (ex.worksheet.kind === 'news-mixed') {
            const picked = [];
            wsBodyEl.querySelectorAll('[data-headline-key].selected').forEach(row => {
                picked.push(row.getAttribute('data-headline-key'));
            });
            answers.headlines = picked.sort();
        }

        if (ex.worksheet.kind === 'mcq-cloze') {
            wsBodyEl.querySelectorAll('[data-mcq-pick].selected').forEach(btn => {
                answers[btn.getAttribute('data-mcq-pick')] = btn.getAttribute('data-mcq-val');
            });
        }

        if (ex.worksheet.kind === 'sports-mixed') {
            wsBodyEl.querySelectorAll('[data-tf-pick].selected').forEach(btn => {
                answers[btn.getAttribute('data-tf-pick')] = btn.getAttribute('data-tf-val');
            });
        }

        return answers;
    }

    function countAnswered(ex, answers) {
        if (!ex) return 0;
        if (ex.worksheet.kind === 'menu-matrix') {
            return Object.keys(answers.ticks || {}).length;
        }
        let count = 0;
        ex.questions.forEach(q => {
            if (q.kind === 'multi-pick') {
                if (Array.isArray(answers.headlines) && answers.headlines.length > 0) count++;
            } else if (String(answers[q.id] || '').trim() !== '') {
                count++;
            }
        });
        return count;
    }

    function renderBottomQuestionNav(ex) {
        const pillsEl = document.getElementById('tej-bnav-pills');
        const partEl = document.getElementById('tej-bnav-part');
        if (partEl && ex) {
            partEl.textContent = (ex.ieltsPart || 'Part 1').replace(/^IELTS\s+/i, '');
        }
        if (!pillsEl || !ex) return;

        pillsEl.innerHTML = ex.questions.map((q, idx) => `
            <button type="button" class="tej-bnav-pill ${idx === 0 ? 'is-active' : ''}" data-bnav-qid="${esc(q.id)}" title="${esc(q.label)}">
                ${idx + 1}
            </button>
        `).join('');

        pillsEl.querySelectorAll('[data-bnav-qid]').forEach(pill => {
            pill.onclick = () => {
                const qid = pill.getAttribute('data-bnav-qid');
                setActiveBottomNavPill(qid);
                if (!wsBodyEl) return;
                const target =
                    wsBodyEl.querySelector(`[data-q-input="${qid}"]`) ||
                    wsBodyEl.querySelector(`[data-ll-text="${qid}"]`) ||
                    wsBodyEl.querySelector(`[data-mcq-id="${qid}"]`) ||
                    wsBodyEl.querySelector(`[data-tf-id="${qid}"]`) ||
                    wsBodyEl.querySelector(`[data-menu-tick="${qid}"]`) ||
                    wsBodyEl.querySelector(`[data-headline-key]`);
                if (target) {
                    target.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    if (typeof target.focus === 'function') target.focus({ preventScroll: true });
                }
            };
        });
    }

    function setActiveBottomNavPill(qid) {
        const pillsEl = document.getElementById('tej-bnav-pills');
        if (!pillsEl) return;
        pillsEl.querySelectorAll('[data-bnav-qid]').forEach(p => {
            p.classList.toggle('is-active', p.getAttribute('data-bnav-qid') === String(qid));
        });
    }

    function updateAnsweredStatus(ex) {
        const statusEl = document.getElementById('ws-answered-status');
        if (!ex) return;
        const answers = collectAnswersFromDom(ex);
        const answered = countAnswered(ex, answers);
        const total = ex.questions.length;

        if (statusEl) {
            statusEl.textContent = `${answered}/${total}`;
            statusEl.classList.toggle('ready', answered >= total);
        }

        const pillsEl = document.getElementById('tej-bnav-pills');
        if (pillsEl) {
            ex.questions.forEach(q => {
                const pill = pillsEl.querySelector(`[data-bnav-qid="${q.id}"]`);
                if (!pill) return;
                let hasAns = false;
                if (ex.worksheet.kind === 'menu-matrix') {
                    hasAns = Boolean(answers.ticks && answers.ticks[q.id]);
                } else if (q.kind === 'multi-pick') {
                    hasAns = Array.isArray(answers.headlines) && answers.headlines.length > 0;
                } else {
                    hasAns = String(answers[q.id] || '').trim() !== '';
                }
                pill.classList.toggle('is-answered', hasAns);
            });
        }
    }

    function bindWorksheetInteractions(ex) {
        if (!wsBodyEl) return;

        const onAnyChange = (changedQid, immediate = false) => {
            if (liveSync.isMirroringActive()) return;
            const ans = collectAnswersFromDom(ex);
            saveDraftAnswers(ex.id, ans);
            updateAnsweredStatus(ex);
            liveSync.notifyChange(changedQid, immediate);
        };

        wsBodyEl.querySelectorAll('[data-q-input]').forEach(inp => {
            inp.addEventListener('input', () => {
                inp.classList.remove('is-correct', 'is-wrong');
                if (ex.worksheet.kind === 'campus-map') {
                    inp.value = inp.value.toUpperCase().replace(/[^A-K]/g, '').slice(0, 1);
                    refreshCampusMapVisual(ex);
                }
                onAnyChange(inp.getAttribute('data-q-input'), false);
            });
            inp.addEventListener('focus', () => {
                const qid = inp.getAttribute('data-q-input');
                setActiveBottomNavPill(qid);
                liveSync.notifyFocus(qid);
                if (ex.worksheet.kind === 'campus-map') {
                    activeMapTargetId = qid;
                    wsBodyEl.querySelectorAll('[data-map-row]').forEach(r => {
                        r.classList.toggle('active-target', r.getAttribute('data-map-row') === activeMapTargetId);
                    });
                }
            });
        });

        // Ex 3 Menu Matrix
        wsBodyEl.querySelectorAll('[data-menu-tick]').forEach(btn => {
            btn.onclick = () => {
                btn.classList.remove('res-correct', 'res-wrong', 'res-missed');
                const checked = btn.classList.toggle('checked');
                btn.textContent = checked ? '✓' : '';
                onAnyChange(btn.getAttribute('data-menu-tick'), true);
            };
        });

        // Ex 8 Interactive SVG Map clicks
        if (ex.worksheet.kind === 'campus-map') {
            bindCampusMapClicks(ex, onAnyChange);
        }

        // Ex 10 Landlady Table
        wsBodyEl.querySelectorAll('[data-ll-cross]').forEach(btn => {
            btn.onclick = () => {
                const rid = btn.getAttribute('data-ll-cross');
                const active = btn.classList.toggle('active');
                btn.textContent = active ? '✗ Not allowed' : 'Đánh dấu ✗';
                const txt = wsBodyEl.querySelector(`[data-ll-text="${rid}"]`);
                if (txt) {
                    txt.disabled = active;
                    if (active) txt.value = '';
                    txt.placeholder = active ? 'Đã chọn: Không cho phép (✗)' : 'Nhập điều kiện nếu được phép...';
                }
                onAnyChange(rid, true);
            };
        });

        wsBodyEl.querySelectorAll('[data-ll-text]').forEach(inp => {
            inp.addEventListener('input', () => {
                const rid = inp.getAttribute('data-ll-text');
                const crossBtn = wsBodyEl.querySelector(`[data-ll-cross="${rid}"]`);
                if (inp.value.trim() && crossBtn && crossBtn.classList.contains('active')) {
                    crossBtn.classList.remove('active');
                    crossBtn.textContent = 'Đánh dấu ✗';
                }
                onAnyChange(rid, false);
            });
            inp.addEventListener('focus', () => {
                liveSync.notifyFocus(inp.getAttribute('data-ll-text'));
            });
        });

        // Ex 11 Pick 3 Headlines
        wsBodyEl.querySelectorAll('[data-headline-key]').forEach(row => {
            row.onclick = () => {
                const sel = row.classList.toggle('selected');
                const box = row.querySelector('.il-tick-btn');
                if (box) {
                    box.classList.toggle('checked', sel);
                    box.textContent = sel ? '✓' : '';
                }
                onAnyChange('1', true);
            };
        });

        // Ex 12 MCQ
        wsBodyEl.querySelectorAll('[data-mcq-pick]').forEach(btn => {
            btn.onclick = () => {
                const qid = btn.getAttribute('data-mcq-pick');
                wsBodyEl.querySelectorAll(`[data-mcq-pick="${qid}"]`).forEach(b => {
                    b.classList.remove('selected', 'is-correct', 'is-wrong');
                });
                btn.classList.add('selected');
                onAnyChange(qid, true);
            };
        });

        // Ex 15 True/False
        wsBodyEl.querySelectorAll('[data-tf-pick]').forEach(btn => {
            btn.onclick = () => {
                const qid = btn.getAttribute('data-tf-pick');
                wsBodyEl.querySelectorAll(`[data-tf-pick="${qid}"]`).forEach(b => {
                    b.classList.remove('selected', 'is-correct', 'is-wrong');
                });
                btn.classList.add('selected');
                onAnyChange(qid, true);
            };
        });
    }

    function bindCampusMapClicks(ex, onAnyChange) {
        const wrap = document.getElementById('campus-map-svg-wrap');
        if (!wrap) return;
        wrap.querySelectorAll('[data-map-letter]').forEach(g => {
            g.onclick = () => {
                const letter = g.getAttribute('data-map-letter');
                const targetInp = wsBodyEl.querySelector(`[data-q-input="${activeMapTargetId}"]`);
                if (targetInp) {
                    const prevTargetId = activeMapTargetId;
                    targetInp.value = letter;
                    targetInp.classList.remove('is-correct', 'is-wrong');
                    // Auto-advance to next place
                    const nextNum = parseInt(activeMapTargetId, 10) + 1;
                    if (nextNum <= 5) {
                        activeMapTargetId = String(nextNum);
                        wsBodyEl.querySelectorAll('[data-map-row]').forEach(r => {
                            r.classList.toggle('active-target', r.getAttribute('data-map-row') === activeMapTargetId);
                        });
                    }
                    refreshCampusMapVisual(ex);
                    onAnyChange(prevTargetId, true);
                }
            };
        });
    }

    function refreshCampusMapVisual(ex) {
        const wrap = document.getElementById('campus-map-svg-wrap');
        if (!wrap) return;
        const answers = collectAnswersFromDom(ex);
        wrap.innerHTML = renderCampusMapSvg(answers);
        bindCampusMapClicks(ex, (changedQid, immediate) => {
            saveDraftAnswers(ex.id, collectAnswersFromDom(ex));
            updateAnsweredStatus(ex);
            liveSync.notifyChange(changedQid, immediate);
        });
    }

    // ========================================================================
    // 9. SMART IELTS GRADING ENGINE + VISUAL FEEDBACK + CLOUD SYNC
    // ========================================================================
    function normalizeAnswerText(str) {
        return String(str || '')
            .trim()
            .toLowerCase()
            .replace(/[–—]/g, '-')
            .replace(/\s+/g, ' ')
            .replace(/[.!?]+$/g, '');
    }

    function checkSingleAnswer(q, rawValue) {
        const raw = String(rawValue || '').trim();
        if (!raw) return false;
        const norm = normalizeAnswerText(raw);

        if (q.matcher === 'regex' && q.pattern) {
            try {
                const re = new RegExp(q.pattern, 'i');
                if (re.test(norm)) return true;
            } catch (e) {}
        }

        const accepted = Array.isArray(q.accepted) ? q.accepted : [];
        return accepted.some(a => normalizeAnswerText(a) === norm);
    }

    function gradeExercise(ex, answers) {
        const results = [];
        let correctCount = 0;

        if (ex.worksheet.kind === 'menu-matrix') {
            const ticks = answers.ticks || {};
            const expectedSet = new Set();
            ex.questions.forEach(q => expectedSet.add(q.id));

            const extraWrongTicks = Object.keys(ticks).filter(k => ticks[k] && !expectedSet.has(k));

            ex.questions.forEach(q => {
                const ticked = Boolean(ticks[q.id]);
                if (ticked) correctCount++;
                results.push({
                    id: q.id,
                    label: q.label,
                    userAnswer: ticked ? `✓ ${q.answerDisplay}` : '(Chưa tích)',
                    expected: q.answerDisplay,
                    isCorrect: ticked
                });
            });

            extraWrongTicks.forEach(wrongKey => {
                const [who, item] = wrongKey.split('-');
                results.push({
                    id: wrongKey,
                    label: `${who === 'wife' ? 'Wife' : 'Husband'} - Chọn thừa`,
                    userAnswer: `✗ ${item}`,
                    expected: 'Không gọi món này',
                    isCorrect: false
                });
            });

            // Penalize extra false ticks so selecting all boxes can't score 100%
            const adjustedCorrect = Math.max(0, correctCount - extraWrongTicks.length);
            const total = ex.questions.length;
            const pct = Math.round((adjustedCorrect / total) * 100);
            return {
                correctCount: adjustedCorrect,
                totalQuestions: total,
                scorePercent: pct,
                estimatedBand: CLOUD ? CLOUD.estimateIeltsBand(adjustedCorrect, total) : '',
                results,
                extraWrongTicks
            };
        }

        ex.questions.forEach(q => {
            if (q.kind === 'multi-pick') {
                const picked = Array.isArray(answers.headlines) ? [...answers.headlines].sort() : [];
                const expected = [...(q.expectedSet || [])].sort();
                const isCorrect = picked.length === expected.length && picked.every((v, i) => v === expected[i]);
                if (isCorrect) correctCount++;
                results.push({
                    id: q.id,
                    label: q.label,
                    userAnswer: picked.length ? picked.join(', ') : '(Chưa chọn)',
                    expected: q.answerDisplay,
                    isCorrect
                });
                return;
            }

            if (q.kind === 'landlady-disallow') {
                const userVal = answers[q.id] || '';
                const isCorrect = userVal === 'not_allowed';
                if (isCorrect) correctCount++;
                results.push({
                    id: q.id,
                    label: q.label,
                    userAnswer: isCorrect ? 'Not allowed (✗)' : (userVal || '(Bỏ trống)'),
                    expected: q.answerDisplay,
                    isCorrect
                });
                return;
            }

            const userVal = String(answers[q.id] || '').trim();
            const isCorrect = checkSingleAnswer(q, userVal);
            if (isCorrect) correctCount++;
            results.push({
                id: q.id,
                label: q.label,
                userAnswer: userVal === 'not_allowed' ? 'Not allowed (✗)' : (userVal || '(Bỏ trống)'),
                expected: q.answerDisplay,
                isCorrect
            });
        });

        const total = ex.questions.length;
        const pct = total > 0 ? Math.round((correctCount / total) * 100) : 0;
        return {
            correctCount,
            totalQuestions: total,
            scorePercent: pct,
            estimatedBand: CLOUD ? CLOUD.estimateIeltsBand(correctCount, total) : '',
            results
        };
    }

    function applyInlineGradingMarks(ex, gradeRes, answers) {
        if (!wsBodyEl || !ex || !gradeRes) return;

        if (ex.worksheet.kind === 'menu-matrix') {
            const ticks = answers.ticks || {};
            const expectedSet = new Set(ex.questions.map(q => q.id));
            wsBodyEl.querySelectorAll('[data-menu-tick]').forEach(btn => {
                const key = btn.getAttribute('data-menu-tick');
                btn.classList.remove('res-correct', 'res-wrong', 'res-missed');
                if (ticks[key] && expectedSet.has(key)) {
                    btn.classList.add('res-correct');
                } else if (ticks[key] && !expectedSet.has(key)) {
                    btn.classList.add('res-wrong');
                    btn.textContent = '✗';
                } else if (!ticks[key] && expectedSet.has(key)) {
                    btn.classList.add('res-missed');
                    btn.textContent = '✓';
                }
            });
            return;
        }

        const resById = {};
        gradeRes.results.forEach(r => { resById[r.id] = r; });

        ex.questions.forEach(q => {
            const r = resById[q.id];
            if (!r) return;
            const inp = wsBodyEl.querySelector(`[data-q-input="${q.id}"], [data-ll-text="${q.id}"]`);
            if (inp) {
                inp.classList.toggle('is-correct', r.isCorrect);
                inp.classList.toggle('is-wrong', !r.isCorrect);
            }

            if (ex.worksheet.kind === 'mcq-cloze' && ['1', '2', '3'].includes(q.id)) {
                const expectedKey = (q.accepted[0] || '').toUpperCase();
                wsBodyEl.querySelectorAll(`[data-mcq-pick="${q.id}"]`).forEach(btn => {
                    const val = btn.getAttribute('data-mcq-val');
                    btn.classList.remove('is-correct', 'is-wrong');
                    if (val === expectedKey) btn.classList.add('is-correct');
                    else if (btn.classList.contains('selected') && val !== expectedKey) btn.classList.add('is-wrong');
                });
            }

            if (ex.worksheet.kind === 'sports-mixed' && parseInt(q.id, 10) >= 11) {
                const expectedVal = (q.accepted[0] || '').toUpperCase();
                wsBodyEl.querySelectorAll(`[data-tf-pick="${q.id}"]`).forEach(btn => {
                    const val = btn.getAttribute('data-tf-val');
                    btn.classList.remove('is-correct', 'is-wrong');
                    if (val === expectedVal) btn.classList.add('is-correct');
                    else if (btn.classList.contains('selected') && val !== expectedVal) btn.classList.add('is-wrong');
                });
            }

            const corrEl = wsBodyEl.querySelector(`[data-q-corr="${q.id}"]`);
            if (corrEl) {
                corrEl.style.display = 'inline-flex';
                corrEl.className = `il-inline-correction ${r.isCorrect ? 'ok' : 'bad'}`;
                corrEl.textContent = r.isCorrect ? '✓' : `→ ${q.answerDisplay}`;
            }

            const navPill = document.querySelector(`#tej-bnav-pills [data-bnav-qid="${q.id}"]`);
            if (navPill) {
                navPill.classList.toggle('is-correct', r.isCorrect);
                navPill.classList.toggle('is-wrong', !r.isCorrect);
            }
        });
    }

    function renderResultAndFeedbackBoxes() {
        const scoreBox = document.getElementById('ws-result-summary-box');
        if (scoreBox) {
            scoreBox.style.display = 'none';
            scoreBox.innerHTML = '';
        }
    }

    async function submitExerciseToCloud(ex, answers, gradeRes) {
        const nowIso = new Date().toISOString();
        const existing = getCloudSub(ex.id);
        const nextAttempts = existing ? (existing.attempts_count || 1) + 1 : 1;

        const rowId = currentAccount ? `${currentAccount.id}__${ex.id}` : `local__${ex.id}`;
        const localRow = {
            id: rowId,
            user_id: currentAccount ? currentAccount.id : 'local',
            section_group: ex.sectionGroup,
            exercise_id: ex.id,
            exercise_title: ex.title,
            track_name: ex.trackLabel,
            answers_json: answers,
            results_json: gradeRes.results,
            correct_count: gradeRes.correctCount,
            total_questions: gradeRes.totalQuestions,
            score_percent: gradeRes.scorePercent,
            estimated_band: gradeRes.estimatedBand,
            attempts_count: nextAttempts,
            is_submitted: true,
            submitted_at: nowIso,
            updated_at: nowIso,
            teacher_score: existing ? (existing.teacher_score || '') : '',
            teacher_feedback: existing ? (existing.teacher_feedback || '') : ''
        };

        saveLocalFallbackSub(ex.id, localRow);
        authState.submissionsByExId[ex.id] = localRow;

        const client = CLOUD ? CLOUD.getClient() : null;
        if (!client || !currentAccount || authState.localPreviewMode) {
            return { ok: true, cloudSynced: false, row: localRow, note: 'Đã lưu kết quả trên trình duyệt (chế độ xem thử).' };
        }

        try {
            const payload = {
                id: rowId,
                user_id: currentAccount.id,
                section_group: ex.sectionGroup,
                exercise_id: ex.id,
                exercise_title: localRow.exercise_title,
                track_name: ex.trackLabel,
                answers_json: answers,
                results_json: gradeRes.results,
                correct_count: gradeRes.correctCount,
                total_questions: gradeRes.totalQuestions,
                score_percent: gradeRes.scorePercent,
                estimated_band: gradeRes.estimatedBand,
                attempts_count: nextAttempts,
                is_submitted: true,
                submitted_at: nowIso,
                updated_at: nowIso
            };

            const { data, error } = await client
                .from('ielts_listening_submissions')
                .upsert(payload, { onConflict: 'id' })
                .select('*')
                .maybeSingle();

            if (error) {
                return {
                    ok: true,
                    cloudSynced: false,
                    row: localRow,
                    note: 'Đã chấm điểm & lưu trên máy (chạy file supabase-setup.sql để bật đồng bộ Supabase Cloud cho Giáo viên).'
                };
            }

            try {
                await client.from('profiles').update({ last_active_at: nowIso }).eq('id', currentAccount.id);
            } catch (e) {}

            const savedRow = { ...localRow, ...(data || {}) };
            authState.submissionsByExId[ex.id] = savedRow;
            saveLocalFallbackSub(ex.id, savedRow);
            return { ok: true, cloudSynced: true, row: savedRow, note: 'Đã chấm điểm tức thì & đồng bộ kết quả lên Supabase Cloud cho Giáo viên!' };
        } catch (err) {
            return { ok: true, cloudSynced: false, row: localRow, note: 'Đã chấm điểm & lưu cục bộ (mất kết nối mạng).' };
        }
    }

    function renderExerciseStudio(ex) {
        if (!ex) return;

        const topbarTitle = document.getElementById('studio-topbar-title');
        if (topbarTitle) topbarTitle.textContent = ex.title;

        const partPill = document.getElementById('studio-part-pill');
        const typeHeading = document.getElementById('studio-type-heading');
        const wsRangeTitle = document.getElementById('ws-range-title');
        const wsQPill = document.getElementById('ws-q-pill');
        const wsExTitle = document.getElementById('ws-ex-title');
        const wsExTitleVi = document.getElementById('ws-ex-title-vi');
        const wsExInst = document.getElementById('ws-ex-instruction');
        const wsWordLimit = document.getElementById('ws-word-limit');
        const audioPartLabel = document.getElementById('tej-audio-part-label');

        const shortPart = (ex.ieltsPart || 'Part 1').replace(/^IELTS\s+/i, '');
        const totalQ = ex.questions.length;

        if (partPill) partPill.textContent = `${ex.ieltsPart} · ${ex.shortType}`;
        if (typeHeading) typeHeading.textContent = ex.questionType;
        if (wsRangeTitle) wsRangeTitle.textContent = `Questions 1 – ${totalQ}`;
        if (wsQPill) wsQPill.textContent = `Questions 1–${totalQ}`;
        if (wsExTitle) wsExTitle.textContent = ex.title;
        if (wsExTitleVi) wsExTitleVi.textContent = ex.titleVi || '';
        if (wsExInst) wsExInst.textContent = ex.instruction;
        if (audioPartLabel) audioPartLabel.innerHTML = `<span>${esc(shortPart)}</span>`;
        if (wsWordLimit) {
            if (ex.wordLimit) {
                wsWordLimit.textContent = ex.wordLimit;
                wsWordLimit.style.display = 'inline-block';
            } else {
                wsWordLimit.style.display = 'none';
            }
        }

        // Keep Pre-Listening always open, show Tapescript open by default (clickable to hide/show)
        setTranscriptOpen(true);
        document.querySelectorAll('[data-sb-lesson-id]').forEach(btn => {
            btn.classList.toggle('is-current', btn.getAttribute('data-sb-lesson-id') === ex.id);
        });

        // Load audio & timer
        loadAudioForExercise(ex);
        resetStudioTimer(ex.sectionGroup === 'section2' ? 480 : 300);

        // Load saved answers (prefer cloud/local submission if no newer draft)
        const cloudSub = getCloudSub(ex.id);
        let draftAns = loadDraftAnswers(ex.id);
        if (Object.keys(draftAns).length === 0 && cloudSub && cloudSub.answers_json) {
            draftAns = cloudSub.answers_json;
        }

        activeMapTargetId = '1';
        if (wsBodyEl) {
            wsBodyEl.innerHTML = renderWorksheetBody(ex, draftAns);
            applyWsFontSize();
            bindWorksheetInteractions(ex);
        }

        renderBottomQuestionNav(ex);
        renderLeftPanes(ex);
        switchLeftTab(currentLeftTab === 'key' ? 'key' : 'script');
        updateAnsweredStatus(ex);

        if (wsSubmitBtn) {
            wsSubmitBtn.innerHTML = (cloudSub && cloudSub.is_submitted)
                ? `<span>Nộp lại</span><i class="fas fa-arrow-right"></i>`
                : `<span>Nộp bài</span><i class="fas fa-arrow-right"></i>`;
        }

        if (cloudSub && cloudSub.is_submitted) {
            const gradeRes = {
                correctCount: cloudSub.correct_count || 0,
                totalQuestions: cloudSub.total_questions || ex.questions.length,
                scorePercent: cloudSub.score_percent || 0,
                estimatedBand: cloudSub.estimated_band || '',
                results: Array.isArray(cloudSub.results_json) ? cloudSub.results_json : []
            };
            applyInlineGradingMarks(ex, gradeRes, draftAns);
            renderResultAndFeedbackBoxes(ex, gradeRes, cloudSub);
        } else {
            renderResultAndFeedbackBoxes(ex, null, null);
        }

        // Prev / Next buttons
        const idx = EXERCISES.findIndex(item => item.id === ex.id);
        const prevBtn = document.getElementById('ws-prev-btn');
        const nextBtn = document.getElementById('ws-next-btn');
        if (prevBtn) {
            prevBtn.disabled = idx <= 0;
            prevBtn.onclick = () => { if (idx > 0) openExercise(EXERCISES[idx - 1].id); };
        }
        if (nextBtn) {
            nextBtn.disabled = idx < 0 || idx >= EXERCISES.length - 1;
            nextBtn.onclick = () => { if (idx < EXERCISES.length - 1) openExercise(EXERCISES[idx + 1].id); };
        }

        const leftScroll = document.getElementById('studio-left-scroll');
        const rightScroll = document.getElementById('studio-right-scroll');
        if (leftScroll) leftScroll.scrollTop = 0;
        if (rightScroll) rightScroll.scrollTop = 0;
    }

    // Submit & Reset Worksheet Buttons
    const wsSubmitBtn = document.getElementById('ws-submit-btn');
    const wsResetBtn = document.getElementById('ws-reset-btn');

    if (wsSubmitBtn) {
        wsSubmitBtn.addEventListener('click', async () => {
            const ex = DATA.byId[currentExerciseId];
            if (!ex || authState.isSubmitting) return;

            const answers = collectAnswersFromDom(ex);
            const answeredCount = countAnswered(ex, answers);
            const totalQ = ex.questions.length;

            if (answeredCount === 0) {
                alert('Bạn chưa điền câu trả lời nào. Hãy nghe và làm bài trước khi bấm "Kiểm tra & Nộp bài" để mở khóa đáp án nhé!');
                return;
            }
            if (answeredCount < totalQ) {
                const okToSubmit = confirm(
                    `Bạn mới điền ${answeredCount}/${totalQ} câu. Bạn có chắc muốn nộp bài luôn để chấm điểm và mở khóa đáp án không?\n\n(Điểm và kết quả lần nộp này sẽ được lưu lên hệ thống của Giáo viên.)`
                );
                if (!okToSubmit) return;
            }

            authState.isSubmitting = true;
            wsSubmitBtn.disabled = true;
            wsSubmitBtn.innerHTML = `<i class="fas fa-spinner fa-spin"></i> Đang chấm &amp; lưu...`;

            saveDraftAnswers(ex.id, answers);
            draftSaver.flush();

            const gradeRes = gradeExercise(ex, answers);
            applyInlineGradingMarks(ex, gradeRes, answers);

            const syncRes = await submitExerciseToCloud(ex, answers, gradeRes);

            // Unlock Script & Answer Key ONLY after submission is recorded
            unlockedScriptSet.add(ex.id);
            unlockedKeySet.add(ex.id);
            showEvidenceSet.add(ex.id);
            renderLeftPanes(ex);

            renderResultAndFeedbackBoxes(ex, gradeRes, syncRes.row, syncRes.note);
            refreshProgressAndHistoryUI();
            liveSync.sendNow('submit');

            authState.isSubmitting = false;
            wsSubmitBtn.disabled = false;
            wsSubmitBtn.innerHTML = `<span>Nộp lại</span><i class="fas fa-arrow-right"></i>`;
        });
    }

    if (wsResetBtn) {
        wsResetBtn.addEventListener('click', () => {
            const ex = DATA.byId[currentExerciseId];
            if (!ex) return;
            if (!confirm(`Xóa toàn bộ câu trả lời hiện tại của bài "${ex.title}" để nghe làm lại từ đầu?`)) return;
            try { localStorage.removeItem(getDraftKey(ex.id)); } catch (e) {}
            if (wsBodyEl) {
                wsBodyEl.innerHTML = renderWorksheetBody(ex, {});
                bindWorksheetInteractions(ex);
            }
            renderBottomQuestionNav(ex);
            updateAnsweredStatus(ex);
            const scoreBox = document.getElementById('ws-result-summary-box');
            if (scoreBox) { scoreBox.style.display = 'none'; scoreBox.innerHTML = ''; }
            liveSync.notifyChange('', true);
        });
    }

    // ========================================================================
    // 10. PROGRESS, HISTORY VIEW & UNIFIED NOTIFICATIONS (LISTENING + SPEAKING)
    // ========================================================================
    document.querySelectorAll('[data-history-filter]').forEach(btn => {
        btn.addEventListener('click', () => {
            historyFilter = btn.getAttribute('data-history-filter') || 'all';
            document.querySelectorAll('[data-history-filter]').forEach(b => b.classList.toggle('active', b === btn));
            renderMySubmissionsView();
        });
    });

    function refreshProgressAndHistoryUI() {
        const subs = Object.values(authState.submissionsByExId || {})
            .filter(s => s && s.is_submitted)
            .sort((a, b) => new Date(b.submitted_at || b.updated_at || 0).getTime() - new Date(a.submitted_at || a.updated_at || 0).getTime());

        const totalEx = EXERCISES.length || 15;
        const spStats = SPEAKING && typeof SPEAKING.getStats === 'function'
            ? SPEAKING.getStats()
            : { totalTopics: 10, totalQuestions: 30, submittedCount: 0, vocabCount: 0 };

        const totalCombined = totalEx + spStats.totalQuestions;
        const doneCombined = subs.length + spStats.submittedCount;
        const pct = totalCombined > 0 ? Math.min(100, Math.round((doneCombined / totalCombined) * 100)) : 0;

        const sbCountEl = document.getElementById('sb-submissions-count');
        const sbSpVocabEl = document.getElementById('sb-sp-vocab-count');
        const sbLsHeadEl = document.getElementById('sb-listening-head-label');
        const sbSpHeadEl = document.getElementById('sb-speaking-head-label');

        updateSidebarProgressForActiveSkill();
        if (sbCountEl) {
            sbCountEl.textContent = String(doneCombined);
            sbCountEl.style.display = doneCombined > 0 ? 'inline-block' : 'none';
        }
        if (sbSpVocabEl) sbSpVocabEl.textContent = String(spStats.vocabCount);
        if (sbLsHeadEl) sbLsHeadEl.textContent = subs.length > 0 ? `Listening (${subs.length}/${totalEx})` : 'Kỹ năng Listening';
        if (sbSpHeadEl) sbSpHeadEl.textContent = spStats.submittedCount > 0 ? `Speaking (${spStats.submittedCount}/${spStats.totalQuestions})` : 'Kỹ năng Speaking';

        // Main Home 2-Skill Hub Pills
        const homeLsPill = document.getElementById('home-listening-pill');
        const homeSpPill = document.getElementById('home-speaking-pill');
        if (homeLsPill) {
            homeLsPill.textContent = subs.length > 0 ? `Đã nộp ${subs.length}/${totalEx} bài` : `Sẵn sàng (${totalEx} Bài nghe)`;
            homeLsPill.classList.toggle('has-progress', subs.length > 0);
        }
        if (homeSpPill) {
            homeSpPill.textContent = spStats.submittedCount > 0
                ? `Đã nộp ${spStats.submittedCount}/${spStats.totalQuestions} câu`
                : `Sẵn sàng (${spStats.totalTopics} Chủ đề)`;
            homeSpPill.classList.toggle('has-progress', spStats.submittedCount > 0);
        }

        document.querySelectorAll('[data-sb-lesson-id]').forEach(btn => {
            const lid = btn.getAttribute('data-sb-lesson-id');
            const isSub = Boolean(lid && authState.submissionsByExId[lid] && authState.submissionsByExId[lid].is_submitted);
            btn.classList.toggle('submitted', isSub);
        });

        // Listening Hub Neo-Brutalist Stats Banner
        const tejTotalEl = document.getElementById('tej-stat-total');
        const tejDoneEl = document.getElementById('tej-stat-done');
        const tejLatestEl = document.getElementById('tej-stat-latest');
        const tejBestEl = document.getElementById('tej-stat-best');

        if (tejTotalEl) tejTotalEl.textContent = String(totalEx);
        if (tejDoneEl) tejDoneEl.textContent = String(subs.length);
        if (tejLatestEl) {
            if (subs.length === 0) {
                tejLatestEl.textContent = '—';
            } else {
                const latestSub = subs[0];
                tejLatestEl.textContent = latestSub.estimated_band
                    ? latestSub.estimated_band.replace(/^Band\s*/i, '')
                    : `${latestSub.score_percent || 0}%`;
            }
        }
        if (tejBestEl) {
            if (subs.length === 0) {
                tejBestEl.textContent = '—';
            } else {
                const bestSub = subs.reduce((best, cur) => ((cur.score_percent || 0) > (best.score_percent || 0) ? cur : best), subs[0]);
                tejBestEl.textContent = bestSub.estimated_band
                    ? bestSub.estimated_band.replace(/^Band\s*/i, '')
                    : `${bestSub.score_percent || 0}%`;
            }
        }

        renderHubCards();
        if (SPEAKING && typeof SPEAKING.renderSpeakingSidebarItems === 'function') {
            SPEAKING.renderSpeakingSidebarItems();
        }
        renderMySubmissionsView();
        renderNotificationBell();
    }

    function renderMySubmissionsView() {
        const listEl = document.getElementById('my-submissions-list');
        const headingEl = document.getElementById('my-submissions-heading');
        const lsSubs = Object.values(authState.submissionsByExId || {})
            .filter(s => s && s.is_submitted)
            .map(sub => ({
                kind: 'listening',
                timeMs: new Date(sub.submitted_at || sub.updated_at || 0).getTime() || 0,
                sub
            }));

        const spSubs = (SPEAKING && typeof SPEAKING.getSubmittedItems === 'function' ? SPEAKING.getSubmittedItems() : [])
            .map(it => ({
                kind: 'speaking',
                timeMs: it.submittedAtMs || 0,
                it
            }));

        const allCombined = [...lsSubs, ...spSubs].sort((a, b) => (b.timeMs || 0) - (a.timeMs || 0));
        const visibleItems = historyFilter === 'listening'
            ? lsSubs.sort((a, b) => (b.timeMs || 0) - (a.timeMs || 0))
            : historyFilter === 'speaking'
                ? spSubs.sort((a, b) => (b.timeMs || 0) - (a.timeMs || 0))
                : allCombined;

        // Update filter tab counts
        const tabAll = document.querySelector('[data-history-filter="all"]');
        const tabLs = document.querySelector('[data-history-filter="listening"]');
        const tabSp = document.querySelector('[data-history-filter="speaking"]');
        if (tabAll) tabAll.textContent = `Tất cả (${allCombined.length})`;
        if (tabLs) tabLs.textContent = `🎧 Kỹ năng Listening (${lsSubs.length})`;
        if (tabSp) tabSp.textContent = `🎙️ Kỹ năng Speaking (${spSubs.length})`;

        if (headingEl) {
            const scopeLabel = historyFilter === 'listening'
                ? 'Bài nghe Listening đã nộp'
                : historyFilter === 'speaking'
                    ? 'Bài nói Speaking Part 1 đã nộp'
                    : 'Tổng bài đã nộp (Listening & Speaking)';
            headingEl.textContent = `${scopeLabel} (${visibleItems.length} bài)`;
        }
        if (!listEl) return;

        if (visibleItems.length === 0) {
            listEl.innerHTML = `
                <div class="ej-history-empty">
                    <p style="font-size:15.5px;font-weight:800;color:#18181B;margin-bottom:6px;">Bạn chưa có bài nộp nào trong mục này.</p>
                    <p style="font-size:13.5px;margin-bottom:16px;">Hãy chọn <strong>Kỹ năng Listening</strong> hoặc <strong>Kỹ năng Speaking</strong> ở trang Tổng quan để luyện tập và nộp bài nhé!</p>
                    <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">
                        <button type="button" class="nb-back-btn" data-open-view="listening-hub">Vào Kỹ năng Listening →</button>
                        <button type="button" class="nb-back-btn" data-open-view="speaking-hub">Vào Kỹ năng Speaking →</button>
                    </div>
                </div>
            `;
            return;
        }

        listEl.innerHTML = visibleItems.map(entry => {
            if (entry.kind === 'listening') {
                const sub = entry.sub;
                const ex = DATA.byId[sub.exercise_id];
                const title = ex ? ex.title : (sub.exercise_title || sub.exercise_id);
                const isSec1 = sub.section_group === 'section1';
                const secStyle = isSec1
                    ? 'background:#FEF3C7;color:#92400E;border:1px solid #F59E0B;'
                    : 'background:#EEF2FF;color:#3730A3;border:1px solid #818CF8;';

                return `
                    <div class="ej-history-card">
                        <div class="ej-history-left">
                            <div class="ej-history-badges">
                                <span style="font-size:11px;font-weight:800;padding:2px 8px;background:#18181B;color:#FFFFFF;border:1px solid #18181B;">🎧 Listening</span>
                                <span style="font-size:11px;font-weight:800;padding:2px 8px;${secStyle}">${isSec1 ? 'Phần 1' : 'Phần 2'}</span>
                                <span style="font-family:'JetBrains Mono',monospace;font-size:11.5px;font-weight:800;padding:2px 8px;background:#F4F1EA;color:#18181B;border:1px solid #18181B;">
                                    ${sub.correct_count || 0}/${sub.total_questions || 0} (${sub.score_percent || 0}%)
                                </span>
                            </div>
                            <div class="ej-history-title">${esc(title)}</div>
                            <div class="ej-history-meta">Đã nộp lúc ${esc(fmtTime(sub.submitted_at || sub.updated_at))} (Lần nộp #${sub.attempts_count || 1})</div>
                        </div>
                        <button type="button" class="nb-back-btn" data-open-exercise="${esc(sub.exercise_id)}">
                            <span>Mở bài &amp; Tapescript</span>
                            <i class="fas fa-arrow-right"></i>
                        </button>
                    </div>
                `;
            }

            // Speaking Part 1 submission card (verbatim from VSTEP Speaking)
            const it = entry.it;
            const rev = it.releasedReview;
            const att = it.att;
            const hasTeacherGrade = Boolean(
                att && ((att.teacherScore && att.teacherScore.trim()) || (att.teacherFeedback && att.teacherFeedback.trim()))
            );
            let statusPillHtml = '';
            if (rev) {
                const isUnread = !rev.student_seen_at;
                const rjHist = rev.review_json || {};
                const cleanBandHist = CLOUD
                    ? CLOUD.formatCleanBandLabel(rjHist.estimated_band, rjHist.level_assessment, rjHist.overall_band ?? rjHist.internal_score)
                    : '';
                const band = cleanBandHist ? ` (${cleanBandHist})` : '';
                statusPillHtml = isUnread
                    ? `<span class="notif-item-tag new-dot">Mới: Đã có bài sửa${esc(band)}</span>`
                    : `<span class="notif-item-tag">✅ Đã có bài sửa${esc(band)}</span>`;
            } else {
                const remain = it.aiReleaseAt && CLOUD ? CLOUD.formatRemainingTime(it.aiReleaseAt) : '';
                statusPillHtml = remain
                    ? `<span class="notif-item-tag" style="background:#FEF3C7;color:#92400E;">⏳ Trả bài sửa sau ${esc(remain)}</span>`
                    : `<span class="notif-item-tag" style="background:#F4F4F5;color:#3F3F46;">Đang hoàn tất bài sửa</span>`;
            }

            return `
                <div class="ej-history-card">
                    <div class="ej-history-left">
                        <div class="ej-history-badges">
                            <span style="font-size:11px;font-weight:800;padding:2px 8px;background:#9A4422;color:#FFFFFF;border:1px solid #18181B;">🎙️ Speaking</span>
                            <span style="font-size:11px;font-weight:800;padding:2px 8px;background:#F3E2D5;color:#7C3418;border:1px solid #C97A50;">
                                Part 1 - Đề ${esc(it.qMeta.topicNumber)} - Câu ${it.qMeta.questionNum}
                            </span>
                            ${att && CLOUD ? `
                                <span style="font-family:'JetBrains Mono',monospace;font-size:11px;font-weight:700;padding:2px 7px;border-radius:4px;background:#F4F4F5;color:#18181B;">
                                    ${CLOUD.formatDuration(att.durationSec)}
                                </span>
                            ` : ''}
                            ${statusPillHtml}
                            ${hasTeacherGrade ? `<span class="notif-item-tag">👨‍🏫 GV đã nhận xét${att.teacherScore ? ` (${esc(att.teacherScore)})` : ''}</span>` : ''}
                        </div>
                        <div class="ej-history-title">${esc(it.qMeta.topicTitle)} — ${esc(it.qMeta.topicTitleVi)}</div>
                        <div class="ej-history-prompt">“${esc(it.qMeta.prompt)}”</div>
                        <div class="ej-history-meta">Đã nộp lúc ${esc(it.submittedAtFormatted || '—')}</div>
                    </div>
                    <button type="button" class="nb-back-btn" data-sp-history-open="${esc(it.qId)}">
                        <span>${rev ? 'Xem bài sửa' : 'Mở câu hỏi'}</span>
                        <i class="fas fa-arrow-right"></i>
                    </button>
                </div>
            `;
        }).join('');
    }

    // Unified Notification Bell (Listening teacher feedback + Speaking AI reviews & teacher feedback)
    const topbarNotifWrap = document.getElementById('topbar-notif-wrap');
    const topbarNotifBtn = document.getElementById('topbar-notif-btn');
    const topbarNotifBadge = document.getElementById('topbar-notif-badge');
    const topbarNotifDropdown = document.getElementById('topbar-notif-dropdown');
    const topbarNotifList = document.getElementById('topbar-notif-list');

    async function markFeedbackAsSeen(exId) {
        const sub = getCloudSub(exId);
        if (!sub || sub.student_seen_feedback_at) return;
        const hasTeacher = Boolean((sub.teacher_score && sub.teacher_score.trim()) || (sub.teacher_feedback && sub.teacher_feedback.trim()));
        if (!hasTeacher) return;
        sub.student_seen_feedback_at = new Date().toISOString();
        renderNotificationBell();
        const client = CLOUD ? CLOUD.getClient() : null;
        if (client && !authState.localPreviewMode) {
            try { await client.rpc('mark_listening_feedback_seen', { p_submission_id: sub.id }); } catch (e) {}
        }
    }

    function renderNotificationBell() {
        if (!topbarNotifWrap || !topbarNotifBtn || !topbarNotifBadge || !topbarNotifList) return;
        if (!currentAccount) {
            topbarNotifWrap.style.display = 'none';
            return;
        }
        topbarNotifWrap.style.display = 'inline-flex';

        const speakingNotifs = SPEAKING && typeof SPEAKING.getNotificationItems === 'function'
            ? SPEAKING.getNotificationItems()
            : [];

        const allNotifs = [...speakingNotifs].sort(
            (a, b) => new Date(b.timestamp || 0).getTime() - new Date(a.timestamp || 0).getTime()
        );

        const unreadCount = allNotifs.filter(n => n.isUnread).length;

        topbarNotifBtn.classList.toggle('has-unread', unreadCount > 0);
        topbarNotifBadge.style.display = unreadCount > 0 ? 'inline-flex' : 'none';
        topbarNotifBadge.textContent = unreadCount > 9 ? '9+' : String(unreadCount);

        if (allNotifs.length === 0) {
            topbarNotifList.innerHTML = `<div class="notif-empty-state">Chưa có thông báo mới.<br/>Khi bài sửa Speaking Part 1 sẵn sàng sau 6 tiếng hoặc có nhận xét từ Giáo viên, thông báo sẽ hiện tại đây.</div>`;
            return;
        }

        topbarNotifList.innerHTML = allNotifs.map((n, idx) => `
            <button type="button" class="notif-item-btn ${n.isUnread ? 'unread' : ''}" data-notif-idx="${idx}">
                <div class="notif-item-top">
                    <span class="notif-item-tag ${n.isUnread ? 'new-dot' : ''}">${esc(n.tagLabel)}</span>
                    <span class="notif-item-time">${esc(fmtTime(n.timestamp))}</span>
                </div>
                <div style="font-size:13px;font-weight:800;color:#18181B;">${esc(n.title)}</div>
                <div style="font-size:12px;color:#52525B;">${esc(n.subtitle)}</div>
            </button>
        `).join('');

        topbarNotifList.querySelectorAll('[data-notif-idx]').forEach(btn => {
            btn.onclick = () => {
                const chosen = allNotifs[parseInt(btn.getAttribute('data-notif-idx'), 10)];
                authState.notifOpen = false;
                topbarNotifDropdown.style.display = 'none';
                if (!chosen) return;
                if (chosen.kind === 'listening' && chosen.exId) {
                    openExercise(chosen.exId);
                } else if (chosen.qId && SPEAKING) {
                    SPEAKING.openQuestionById(chosen.qId, true);
                }
            };
        });
    }

    if (topbarNotifBtn && topbarNotifDropdown) {
        topbarNotifBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            authState.notifOpen = !authState.notifOpen;
            topbarNotifDropdown.style.display = authState.notifOpen ? 'block' : 'none';
            topbarNotifBtn.setAttribute('aria-expanded', authState.notifOpen ? 'true' : 'false');
        });
        document.addEventListener('click', (e) => {
            if (authState.notifOpen && !e.target.closest('#topbar-notif-wrap')) {
                authState.notifOpen = false;
                topbarNotifDropdown.style.display = 'none';
            }
        });
    }

    // ========================================================================
    // 11. SUPABASE AUTH GATE & MANDATORY PROFILE SETUP (MATCHES VSTEP WRITING)
    // ========================================================================
    const authGateEl = document.getElementById('listening-auth-gate');
    const topbarTeacherLink = document.getElementById('topbar-teacher-link');
    const topbarAccountWrap = document.getElementById('topbar-account-wrap');
    const topbarAccountPill = document.getElementById('topbar-account-pill');
    const topbarAccountDropdown = document.getElementById('topbar-account-dropdown');
    const topbarAccountLogoutBtn = document.getElementById('topbar-account-logout-btn');
    const topbarUserName = document.getElementById('topbar-user-name');

    function closeAccountDropdown() {
        if (topbarAccountDropdown) topbarAccountDropdown.style.display = 'none';
        if (topbarAccountPill) topbarAccountPill.setAttribute('aria-expanded', 'false');
    }

    function isPrimaryAdminEmail(email) {
        const lower = String(email || '').trim().toLowerCase();
        return lower === 'mtung0208@gmail.com' || lower.startsWith('mtung0208@');
    }

    function syncTopbarAccountUI() {
        if (!currentAccount) {
            if (topbarTeacherLink) topbarTeacherLink.style.display = 'none';
            if (topbarNotifWrap) topbarNotifWrap.style.display = 'none';
            if (topbarAccountWrap) topbarAccountWrap.style.display = 'none';
            closeAccountDropdown();
            return;
        }
        const isAdminAcc = isPrimaryAdminEmail(currentAccount.email);
        const displayName = isAdminAcc ? 'admin' : (currentAccount.name || currentAccount.email);
        if (topbarTeacherLink) topbarTeacherLink.style.display = authState.isTeacher ? 'inline-flex' : 'none';
        if (topbarAccountWrap) topbarAccountWrap.style.display = 'inline-flex';
        if (topbarUserName) topbarUserName.textContent = displayName;
        refreshProgressAndHistoryUI();
    }

    async function handleSignOut(askConfirm = false) {
        if (askConfirm && !confirm('Bạn có muốn đăng xuất khỏi tài khoản hiện tại?')) return;
        stopAllAudio();
        liveSync.disconnect();
        if (SPEAKING) SPEAKING.resetForSignOut();
        draftSaver.flush();
        const client = CLOUD ? CLOUD.getClient() : null;
        if (client && !authState.localPreviewMode) {
            try { await client.auth.signOut(); } catch (e) {}
        }
        currentAccount = null;
        authState.localPreviewMode = false;
        authState.isTeacher = false;
        authState.needsProfileSetup = false;
        authState.submissionsByExId = {};
        authState.authMode = 'login';
        authState.authError = '';
        authState.authInfo = '';
        authState.authLoading = false;
        navigateToView('home-dashboard');
        renderAuthGate();
    }

    if (topbarAccountPill && topbarAccountDropdown) {
        topbarAccountPill.addEventListener('click', (e) => {
            e.stopPropagation();
            const isOpen = topbarAccountDropdown.style.display === 'block';
            if (topbarNotifDropdown) topbarNotifDropdown.style.display = 'none';
            topbarAccountDropdown.style.display = isOpen ? 'none' : 'block';
            topbarAccountPill.setAttribute('aria-expanded', isOpen ? 'false' : 'true');
        });

        topbarAccountDropdown.addEventListener('click', (e) => {
            const item = e.target.closest('.account-dropdown-item');
            if (item) closeAccountDropdown();
        });

        document.addEventListener('click', (e) => {
            if (topbarAccountWrap && !topbarAccountWrap.contains(e.target)) {
                closeAccountDropdown();
            }
        });
    }

    if (topbarAccountLogoutBtn) {
        topbarAccountLogoutBtn.addEventListener('click', () => {
            closeAccountDropdown();
            handleSignOut(true);
        });
    }

    function renderAuthCardHtml() {
        const isReg = authState.authMode === 'register';
        return `
            <div class="auth-wrapper">
                <div class="auth-card-box">
                    <div style="margin-bottom:10px;">
                        <span class="auth-badge-tag">IELTS BASIC - TÀI KHOẢN HỌC VIÊN</span>
                    </div>

                    <h1 style="font-size:22px;font-weight:900;color:#18181B;margin-bottom:6px;">
                        ${isReg ? 'Tạo tài khoản học viên' : 'Đăng nhập học tập'}
                    </h1>
                    <p style="font-size:13.5px;color:#52525B;line-height:1.5;margin-bottom:16px;">
                        ${isReg
                            ? `Đăng nhập nhanh bằng Google hoặc tạo tài khoản để luyện Kỹ năng Listening (15 bài nghe) và Kỹ năng Speaking (${(window.SPEAKING_TOPICS || []).length} chủ đề Part 1).`
                            : 'Đăng nhập bằng tài khoản Google hoặc email của bạn để tiếp tục luyện IELTS Listening & Speaking và xem nhận xét từ Giáo viên.'}
                    </p>

                    <button type="button" class="google-auth-btn" id="btn-google-login" ${authState.authLoading ? 'disabled' : ''}>
                        ${CLOUD ? CLOUD.renderGoogleIconSvg(19) : ''}
                        <span>${authState.authLoading ? 'Đang kết nối tới Google...' : 'Tiếp tục với Google'}</span>
                    </button>

                    <div class="auth-or-divider"><span>Hoặc dùng tài khoản Email</span></div>

                    <div class="auth-tabs-row">
                        <button type="button" class="auth-tab ${!isReg ? 'active' : ''}" id="btn-tab-login">Đăng nhập</button>
                        <button type="button" class="auth-tab ${isReg ? 'active' : ''}" id="btn-tab-register">Tạo tài khoản mới</button>
                    </div>

                    ${authState.authError ? `<div style="padding:8px 12px;border:1.5px solid #DC2626;background:#FEF2F2;color:#B91C1C;font-size:12.5px;font-weight:700;margin-bottom:12px;">⚠️ ${esc(authState.authError)}</div>` : ''}
                    ${authState.authInfo ? `<div style="padding:8px 12px;border:1.5px solid #16A34A;background:#F0FDF4;color:#166534;font-size:12.5px;font-weight:700;margin-bottom:12px;">✓ ${esc(authState.authInfo)}</div>` : ''}

                    <form id="auth-form" onsubmit="return false;">
                        ${isReg ? `
                            <div class="form-field">
                                <label class="form-label" for="inp-auth-name">Họ và tên đầy đủ</label>
                                <input type="text" id="inp-auth-name" class="form-input" placeholder="Ví dụ: Nguyễn Minh Tùng" required />
                            </div>
                            <div class="form-field">
                                <label class="form-label">Chọn lớp học của bạn *</label>
                                <div class="class-select-grid">
                                    ${(CLOUD ? CLOUD.CLASS_LIST : ['IELTS Basic']).map(cls => `
                                        <button type="button" class="class-option-btn ${authState.regSelectedClass === cls ? 'active' : ''}" data-reg-class="${cls}">Lớp ${cls}</button>
                                    `).join('')}
                                </div>
                            </div>
                        ` : ''}

                        <div class="form-field">
                            <label class="form-label" for="inp-auth-email">Email</label>
                            <input type="email" id="inp-auth-email" class="form-input" placeholder="Nhập email của bạn..." required />
                        </div>

                        <div class="form-field">
                            <label class="form-label" for="inp-auth-pass">Mật khẩu</label>
                            <input type="password" id="inp-auth-pass" class="form-input" placeholder="Nhập mật khẩu..." required />
                        </div>

                        <button type="submit" class="form-submit-btn" ${authState.authLoading ? 'disabled' : ''}>
                            ${isReg ? 'Tạo tài khoản &amp; Vào học →' : 'Đăng nhập →'}
                        </button>
                    </form>
                </div>
            </div>
        `;
    }

    function renderProfileSetupHtml() {
        return `
            <div class="auth-wrapper">
                <div class="auth-card-box">
                    <div style="margin-bottom:10px;">
                        <span class="auth-badge-tag">THÔNG TIN HỌC VIÊN - BẮT BUỘC</span>
                    </div>
                    <h1 style="font-size:21px;font-weight:900;color:#18181B;margin-bottom:6px;">Hoàn tất thông tin học viên</h1>
                    <p style="font-size:13.5px;color:#52525B;line-height:1.5;margin-bottom:16px;">
                        Vui lòng nhập đầy đủ <strong>Họ và tên</strong> và chọn đúng <strong>Lớp</strong> của bạn để Giáo viên nhận diện và theo dõi kết quả bài nghe chính xác.
                    </p>

                    ${authState.isTeacher ? `
                        <div style="margin-bottom:14px;">
                            <a href="./teacher.html" class="top-pill-btn teacher-nav-pill" style="width:100%;justify-content:center;height:38px;">
                                👨‍🏫 Vào thẳng Trang Giáo viên →
                            </a>
                        </div>
                    ` : ''}

                    ${authState.profileFormError ? `<div style="padding:8px 12px;border:1.5px solid #DC2626;background:#FEF2F2;color:#B91C1C;font-size:12.5px;font-weight:700;margin-bottom:12px;">⚠️ ${esc(authState.profileFormError)}</div>` : ''}

                    <form id="profile-setup-form" onsubmit="return false;">
                        <div class="form-field">
                            <label class="form-label" for="inp-setup-fullname">Họ và tên đầy đủ *</label>
                            <input type="text" id="inp-setup-fullname" class="form-input" placeholder="Ví dụ: Nguyễn Văn An" value="${esc(authState.profileFormName)}" required />
                        </div>
                        <div class="form-field" style="margin-bottom:16px;">
                            <label class="form-label">Chọn lớp của bạn *</label>
                            <div class="class-select-grid">
                                ${(CLOUD ? CLOUD.CLASS_LIST : ['IELTS Basic']).map(cls => `
                                    <button type="button" class="class-option-btn ${authState.profileFormClass === cls ? 'active' : ''}" data-setup-class="${cls}">Lớp ${cls}</button>
                                `).join('')}
                            </div>
                        </div>
                        <button type="submit" class="form-submit-btn" ${authState.profileSaving ? 'disabled' : ''}>
                            ${authState.profileSaving ? 'Đang lưu thông tin...' : 'Lưu thông tin &amp; Vào học →'}
                        </button>
                        <button type="button" id="btn-logout-account" style="width:100%;height:36px;margin-top:8px;border:none;background:transparent;color:#71717A;font-weight:600;font-size:12.5px;cursor:pointer;">
                            Đăng xuất tài khoản khác
                        </button>
                    </form>
                </div>
            </div>
        `;
    }

    function bindAuthGateEvents() {
        const btnLogin = document.getElementById('btn-tab-login');
        if (btnLogin) btnLogin.onclick = () => { authState.authMode = 'login'; authState.authError = ''; renderAuthGate(); };

        const btnReg = document.getElementById('btn-tab-register');
        if (btnReg) btnReg.onclick = () => { authState.authMode = 'register'; authState.authError = ''; renderAuthGate(); };

        const btnGoogle = document.getElementById('btn-google-login');
        if (btnGoogle) {
            btnGoogle.onclick = async () => {
                authState.authError = '';
                authState.authInfo = '';
                authState.authLoading = true;
                renderAuthGate();
                const { error } = await CLOUD.signInWithGoogle();
                if (error) {
                    authState.authLoading = false;
                    authState.authError = 'Không thể mở đăng nhập Google: ' + (error.message || 'Lỗi kết nối');
                    renderAuthGate();
                }
            };
        }

        document.querySelectorAll('[data-reg-class]').forEach(btn => {
            btn.onclick = () => {
                authState.regSelectedClass = btn.getAttribute('data-reg-class');
                document.querySelectorAll('[data-reg-class]').forEach(b => b.classList.toggle('active', b === btn));
            };
        });

        document.querySelectorAll('[data-setup-class]').forEach(btn => {
            btn.onclick = () => {
                authState.profileFormClass = btn.getAttribute('data-setup-class');
                document.querySelectorAll('[data-setup-class]').forEach(b => b.classList.toggle('active', b === btn));
            };
        });

        const authForm = document.getElementById('auth-form');
        if (authForm) {
            authForm.onsubmit = async e => {
                e.preventDefault();
                const client = CLOUD ? CLOUD.getClient() : null;
                if (!client) {
                    authState.authError = 'Chưa cấu hình kết nối Supabase.';
                    renderAuthGate();
                    return;
                }
                const nameEl = document.getElementById('inp-auth-name');
                const email = (document.getElementById('inp-auth-email').value || '').trim().toLowerCase();
                const password = (document.getElementById('inp-auth-pass').value || '').trim();
                const name = (nameEl ? nameEl.value : '').trim();
                const chosenClass = authState.regSelectedClass || CLOUD.CLASS_LIST[0];

                if (!email || !password) {
                    authState.authError = 'Vui lòng nhập đầy đủ Email và Mật khẩu.';
                    renderAuthGate();
                    return;
                }

                authState.authLoading = true;
                authState.authError = '';
                authState.authInfo = '';
                renderAuthGate();

                if (authState.authMode === 'register') {
                    if (!name) {
                        authState.authLoading = false;
                        authState.authError = 'Vui lòng nhập đầy đủ họ và tên của bạn.';
                        renderAuthGate();
                        return;
                    }
                    if (password.length < 6) {
                        authState.authLoading = false;
                        authState.authError = 'Mật khẩu cần tối thiểu 6 ký tự.';
                        renderAuthGate();
                        return;
                    }
                    const { data, error } = await client.auth.signUp({
                        email,
                        password,
                        options: {
                            data: { full_name: CLOUD.formatStoredFullName(name, chosenClass), class_name: chosenClass },
                            emailRedirectTo: CLOUD.getRedirectUrl()
                        }
                    });
                    authState.authLoading = false;
                    if (error) {
                        authState.authError = error.message || 'Không thể tạo tài khoản.';
                        renderAuthGate();
                        return;
                    }
                    if (data && data.session && data.user) {
                        await loadCloudStudentData(data.user);
                    } else {
                        authState.authInfo = "Đăng ký thành công! Vui lòng kiểm tra Email để xác nhận, hoặc bấm 'Tiếp tục với Google' để vào học ngay.";
                        authState.authMode = 'login';
                        renderAuthGate();
                    }
                } else {
                    const { data, error } = await client.auth.signInWithPassword({ email, password });
                    authState.authLoading = false;
                    if (error) {
                        authState.authError = 'Email hoặc mật khẩu chưa đúng (hoặc tài khoản chưa xác nhận email).';
                        renderAuthGate();
                        return;
                    }
                    if (data && data.user) {
                        await loadCloudStudentData(data.user);
                    }
                }
            };
        }

        const profileForm = document.getElementById('profile-setup-form');
        if (profileForm) {
            profileForm.onsubmit = async e => {
                e.preventDefault();
                const client = CLOUD ? CLOUD.getClient() : null;
                if (!client || !currentAccount) return;
                const nameInp = document.getElementById('inp-setup-fullname');
                const cleanName = (nameInp ? nameInp.value : authState.profileFormName).trim();
                const chosenClass = CLOUD && typeof CLOUD.normalizeClassName === 'function'
                    ? CLOUD.normalizeClassName(authState.profileFormClass)
                    : String(authState.profileFormClass || '').trim();

                authState.profileFormName = cleanName;
                if (!cleanName) {
                    authState.profileFormError = 'Vui lòng nhập đầy đủ họ và tên của bạn.';
                    renderAuthGate();
                    return;
                }
                if (!chosenClass || !CLOUD.CLASS_LIST.includes(chosenClass)) {
                    authState.profileFormError = `Vui lòng chọn lớp của bạn (${CLOUD.CLASS_LIST.join(', ')}).`;
                    renderAuthGate();
                    return;
                }

                const storedFullName = CLOUD.formatStoredFullName(cleanName, chosenClass);
                authState.profileSaving = true;
                authState.profileFormError = '';
                renderAuthGate();

                const { error: profErr } = await client.from('profiles').upsert({
                    id: currentAccount.id,
                    email: currentAccount.email,
                    full_name: storedFullName,
                    last_active_at: new Date().toISOString()
                }, { onConflict: 'id' });

                authState.profileSaving = false;
                if (profErr) {
                    authState.profileFormError = 'Không lưu được thông tin: ' + profErr.message;
                    renderAuthGate();
                    return;
                }
                try {
                    await client.auth.updateUser({ data: { full_name: storedFullName, class_name: chosenClass } });
                } catch (err) {}

                currentAccount.name = cleanName;
                currentAccount.className = chosenClass;
                authState.needsProfileSetup = false;
                if (SPEAKING) SPEAKING.initForUser(currentAccount, authState.isTeacher, false);
                renderAuthGate();
            };
        }

        const btnLogout = document.getElementById('btn-logout-account');
        if (btnLogout) btnLogout.onclick = () => handleSignOut(false);
    }

    function renderAuthGate() {
        if (!authGateEl || !appLayout) return;
        if (!CLOUD) {
            authGateEl.style.display = 'none';
            appLayout.style.display = '';
            return;
        }
        if (currentAccount && !authState.needsProfileSetup) {
            authGateEl.style.display = 'none';
            authGateEl.innerHTML = '';
            appLayout.style.display = '';
            syncTopbarAccountUI();
            return;
        }
        appLayout.style.display = 'none';
        authGateEl.style.display = 'block';
        authGateEl.innerHTML = currentAccount && authState.needsProfileSetup
            ? renderProfileSetupHtml()
            : renderAuthCardHtml();
        bindAuthGateEvents();
    }

    async function loadCloudStudentData(sessionUser) {
        const client = CLOUD ? CLOUD.getClient() : null;
        if (!client || !sessionUser) return;

        const uid = sessionUser.id;
        const email = String(sessionUser.email || '').trim().toLowerCase();
        const wantsPracticeMode = new URLSearchParams(window.location.search).get('mode') === 'practice';
        const isPrimaryTeacherEmail = isPrimaryAdminEmail(email);

        if (isPrimaryTeacherEmail && !wantsPracticeMode) {
            setTimeout(() => {
                window.location.replace('./teacher.html');
            }, 120);
            return;
        }

        const meta = sessionUser.user_metadata || {};
        const appMeta = sessionUser.app_metadata || {};
        const fallbackName = isPrimaryTeacherEmail
            ? 'admin'
            : (String(meta.full_name || meta.name || '').trim() ||
                email.split('@')[0].replace(/[._-]+/g, ' ').replace(/\b\w/g, c => c.toUpperCase()));

        authState.authLoading = true;
        renderAuthGate();

        const [profileRes, subsRes, teacherRes] = await Promise.all([
            client.from('profiles').select('*').eq('id', uid).maybeSingle(),
            client.from('ielts_listening_submissions').select('*').eq('user_id', uid),
            client.rpc('is_teacher')
        ]);

        authState.isTeacher = Boolean(teacherRes && !teacherRes.error && teacherRes.data === true) || isPrimaryTeacherEmail;
        if (authState.isTeacher && !wantsPracticeMode) {
            window.location.replace('./teacher.html');
            return;
        }

        const rawStoredName = (profileRes && profileRes.data && profileRes.data.full_name) || fallbackName;
        const parsed = CLOUD.parseFullNameAndClass(rawStoredName);
        const normalizedMetaClass = CLOUD && typeof CLOUD.normalizeClassName === 'function'
            ? CLOUD.normalizeClassName(meta.class_name || '')
            : '';
        const resolvedClass = parsed.className || normalizedMetaClass || '';
        const resolvedName = isPrimaryTeacherEmail ? 'admin' : (parsed.fullName || fallbackName);
        const storedFullName = isPrimaryTeacherEmail ? 'admin' : CLOUD.formatStoredFullName(resolvedName, resolvedClass);

        try {
            await client.from('profiles').upsert({
                id: uid,
                email: email,
                full_name: storedFullName,
                avatar_url: meta.avatar_url || meta.picture || '',
                auth_provider: appMeta.provider || 'email',
                last_active_at: new Date().toISOString()
            }, { onConflict: 'id' });
        } catch (e) {}

        currentAccount = { id: uid, name: resolvedName, className: resolvedClass, email };

        const subsMap = { ...loadLocalFallbackSubs() };
        if (Array.isArray(subsRes.data)) {
            subsRes.data.forEach(row => {
                if (row && row.exercise_id) subsMap[row.exercise_id] = row;
            });
        }

        authState.submissionsByExId = subsMap;
        authState.needsProfileSetup = !resolvedClass && !authState.isTeacher;
        authState.profileFormName = resolvedName;
        authState.profileFormClass = resolvedClass || CLOUD.CLASS_LIST[0];
        authState.authLoading = false;

        renderAuthGate();
        refreshProgressAndHistoryUI();
        liveSync.connect();
        if (SPEAKING) {
            SPEAKING.initForUser(currentAccount, authState.isTeacher, false);
        }
    }

    // ========================================================================
    // 12. BOOTSTRAP
    // ========================================================================
    if (SPEAKING && typeof SPEAKING.configure === 'function') {
        SPEAKING.configure({
            onStateChanged: () => {
                refreshProgressAndHistoryUI();
                const curView = viewHistory[viewHistory.length - 1];
                if (curView === 'speaking-studio') {
                    updateTopbarForView('speaking-studio');
                }
            },
            onOpenStudioView: () => {
                navigateToView('speaking-studio');
            },
            onOpenHubView: () => {
                navigateToView('speaking-hub');
            },
            onOpenHomeView: () => {
                navigateToView('home-dashboard');
            }
        });
    }

    buildStaticAndDynamicCatalogs();
    if (SPEAKING) {
        SPEAKING.renderSpeakingHub();
        SPEAKING.renderSpeakingSidebarItems();
    }
    updateTopbarForView('home-dashboard');

    (async function bootstrapListeningApp() {
        // Localhost-only preview param strictly for local UI inspection
        const params = new URLSearchParams(window.location.search);
        const isLocalhost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
        if (isLocalhost && params.get('preview') === 'student') {
            authState.localPreviewMode = true;
            currentAccount = { id: 'preview-local', name: 'Thắm Lê', className: 'IELTS Basic', email: 'hocvien@demo.local' };
            authState.submissionsByExId = loadLocalFallbackSubs();
            if (SPEAKING) SPEAKING.initForUser(currentAccount, false, true);
            renderAuthGate();
            refreshProgressAndHistoryUI();
            return;
        }

        if (!CLOUD) {
            renderAuthGate();
            return;
        }
        const client = CLOUD.getClient();
        if (!client) {
            authState.authError = 'Chưa cấu hình kết nối Supabase.';
            renderAuthGate();
            return;
        }

        let authLoadInFlight = false;
        async function handleSessionUser(sessionUser) {
            if (!sessionUser || authLoadInFlight) return;
            if (currentAccount && currentAccount.id === sessionUser.id) return;
            authLoadInFlight = true;
            try {
                await loadCloudStudentData(sessionUser);
            } finally {
                authLoadInFlight = false;
            }
        }

        const oauthErr = CLOUD.extractOAuthErrorFromUrl ? CLOUD.extractOAuthErrorFromUrl() : '';
        if (oauthErr) {
            authState.authError = 'Đăng nhập Google không thành công: ' + oauthErr;
        } else if (CLOUD.hasAuthCallbackParams && CLOUD.hasAuthCallbackParams()) {
            authState.authLoading = true;
        }

        renderAuthGate();

        // Register listener BEFORE getSession() and defer async Supabase calls out of lock
        client.auth.onAuthStateChange((event, session) => {
            if ((event === 'INITIAL_SESSION' || event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') && session && session.user) {
                setTimeout(() => {
                    handleSessionUser(session.user);
                }, 0);
            } else if (event === 'SIGNED_OUT') {
                if (SPEAKING) SPEAKING.resetForSignOut();
                currentAccount = null;
                authState.isTeacher = false;
                authState.needsProfileSetup = false;
                authState.submissionsByExId = {};
                authState.authLoading = false;
                renderAuthGate();
            } else if (event === 'INITIAL_SESSION' && !session) {
                if (authState.authLoading) {
                    authState.authLoading = false;
                    renderAuthGate();
                }
            }
        });

        const { data, error: sessErr } = await client.auth.getSession();
        if (sessErr && !authState.authError) {
            authState.authError = 'Lỗi phiên đăng nhập: ' + sessErr.message;
            authState.authLoading = false;
            renderAuthGate();
        } else if (data && data.session && data.session.user) {
            await handleSessionUser(data.session.user);
        } else if (authState.authLoading && !(CLOUD.hasAuthCallbackParams && CLOUD.hasAuthCallbackParams())) {
            authState.authLoading = false;
            renderAuthGate();
        }
    })();
});
