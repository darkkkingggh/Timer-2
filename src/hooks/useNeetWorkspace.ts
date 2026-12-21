import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testConnection,
} from '../lib/firebase';
import {
  DEFAULT_TESTS,
  THEMES,
  type PriorityLevel,
  type ScheduledTest,
  type StudySubject,
  type SubjectKey,
  type SubjectName,
  type TestType,
  type ThemePalette,
} from '../data/neetData';
import {
  applyDailyCheck,
  applyStudyStreak,
  calculateStudySessionXp,
  clampSubjectScore,
  createSafeId,
  formatLocalDate,
  getBookChapterKey,
  getDefaultWorkspace,
  getUnlockedThemes,
  isThemeUnlocked,
  parseBackupJson,
  purchaseShopItem,
  type StudySession,
  type TestScore,
  type TimerSettings,
  type TrackerItem,
  type WorkspaceState,
} from '../utils/neetLogic';

const STORAGE_KEY = 'neetOS_v3';
const LEGACY_KEY = 'neetOS_v2';

function loadInitialLocal(): WorkspaceState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = parseBackupJson(raw);
      if (parsed) return parsed;
    }
    // Migrate legacy v2 data if present
    const legacyRaw = localStorage.getItem(LEGACY_KEY);
    if (legacyRaw) {
      const legacy = JSON.parse(legacyRaw);
      const base = getDefaultWorkspace();
      const items: TrackerItem[] = [];
      if (Array.isArray(legacy.backlogs)) {
        legacy.backlogs.forEach((b: { subject?: string; text?: string }) => {
          if (b?.text) {
            items.push({
              id: createSafeId('bl'),
              kind: 'backlog',
              subject: (['Physics', 'Chemistry', 'Botany', 'Zoology'].includes(b.subject || '')
                ? b.subject
                : 'Physics') as SubjectName,
              text: String(b.text).slice(0, 200),
              priority: 'medium',
              createdAt: Date.now(),
            });
          }
        });
      }
      if (Array.isArray(legacy.weakTopics)) {
        legacy.weakTopics.forEach((w: { subject?: string; text?: string }) => {
          if (w?.text) {
            items.push({
              id: createSafeId('wk'),
              kind: 'weak',
              subject: (['Physics', 'Chemistry', 'Botany', 'Zoology'].includes(w.subject || '')
                ? w.subject
                : 'Physics') as SubjectName,
              text: String(w.text).slice(0, 200),
              priority: 'high',
              createdAt: Date.now(),
            });
          }
        });
      }
      return {
        ...base,
        xp: typeof legacy.xp === 'number' ? Math.max(0, Math.floor(legacy.xp)) : 0,
        streak: typeof legacy.streak === 'number' ? Math.max(0, Math.floor(legacy.streak)) : 0,
        lastStudyDate: typeof legacy.lastStudyDate === 'string' ? legacy.lastStudyDate : '',
        classDone: legacy.classDone && typeof legacy.classDone === 'object' ? legacy.classDone : {},
        bookProgress:
          legacy.bookProgress && typeof legacy.bookProgress === 'object' ? legacy.bookProgress : {},
        purchased: Array.isArray(legacy.purchased) ? legacy.purchased : [],
        items,
      };
    }
  } catch {
    // fallback cleanly
  }
  return getDefaultWorkspace();
}

export function useNeetWorkspace() {
  const [state, setState] = useState<WorkspaceState>(() => {
    const initial = loadInitialLocal();
    const { nextState } = applyDailyCheck(initial, formatLocalDate());
    return nextState;
  });

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [syncStatus, setSyncStatus] = useState<'local' | 'syncing' | 'synced'>('local');
  const [toast, setToast] = useState<{ message: string; accent?: string } | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const cloudInitializedRef = useRef(false);
  const skipNextCloudPushRef = useRef(false);
  const debounceTimerRef = useRef<number | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  const notify = useCallback((message: string, accent?: string) => {
    setToast({ message, accent });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2800);
  }, []);

  // Persist to localStorage on state changes
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state]);

  // Active Theme Palette & Dynamic CSS Variables
  const unlockedThemes = useMemo(() => getUnlockedThemes(state.purchased), [state.purchased]);

  const activeTheme: ThemePalette = useMemo(() => {
    const found = unlockedThemes.find((t) => t.id === state.themeId);
    return found || unlockedThemes[0] || THEMES[0];
  }, [state.themeId, unlockedThemes]);

  useEffect(() => {
    const root = document.documentElement.style;
    root.setProperty('--accent', activeTheme.accent);
    root.setProperty('--accent-rgb', activeTheme.rgb);
    root.setProperty('--accent-secondary', activeTheme.secondary);
  }, [activeTheme]);

  const [cycleIntervalSec, setCycleIntervalSecState] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem('neetOS_cycle_sec_v1'));
      if (saved === 15 || saved === 30 || saved === 60) return saved;
    } catch {
      // ignore
    }
    return 30;
  });

  const setCycleIntervalSec = useCallback((sec: 15 | 30 | 60) => {
    setCycleIntervalSecState(sec);
    try {
      localStorage.setItem('neetOS_cycle_sec_v1', String(sec));
    } catch {
      // ignore
    }
  }, []);

  // Preserved dynamic UI color-shifting cycle across all unlocked palettes
  useEffect(() => {
    if (!state.autoCycleTheme || unlockedThemes.length <= 1) return;
    const id = window.setInterval(() => {
      setState((prev) => {
        const list = getUnlockedThemes(prev.purchased);
        if (list.length <= 1) return prev;
        const curIdx = list.findIndex((t) => t.id === prev.themeId);
        const nextTheme = list[(curIdx + 1) % list.length];
        return { ...prev, themeId: nextTheme.id };
      });
    }, cycleIntervalSec * 1000);
    return () => window.clearInterval(id);
  }, [state.autoCycleTheme, unlockedThemes.length, cycleIntervalSec]);

  // Firebase connection test + Auth listener
  useEffect(() => {
    void testConnection();
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
      if (!u) {
        cloudInitializedRef.current = false;
        setSyncStatus('local');
      }
    });
    return unsub;
  }, []);

  // Build Firestore-safe profile payload strictly matching firestore.rules
  const buildWorkspaceDocPayload = useCallback((ws: WorkspaceState, uid: string, isCreate: boolean) => {
    const base = {
      ownerId: uid,
      xp: Math.max(0, Math.min(10000000, Math.floor(ws.xp))),
      streak: Math.max(0, Math.min(5000, Math.floor(ws.streak))),
      streakFreezes: Math.max(0, Math.min(50, Math.floor(ws.streakFreezes))),
      lastStudyDate: ws.lastStudyDate.slice(0, 16),
      lastLoginDate: ws.lastLoginDate.slice(0, 16),
      themeId: (ws.themeId || 'aurora').slice(0, 40),
      autoCycleTheme: Boolean(ws.autoCycleTheme),
      equippedTitle: ws.equippedTitle.slice(0, 64),
      equippedBadges: ws.equippedBadges.slice(0, 5),
      purchased: ws.purchased.slice(0, 30),
      timerSettings: {
        study: Math.max(1, Math.min(180, Math.floor(ws.timerSettings.study))),
        break: Math.max(1, Math.min(60, Math.floor(ws.timerSettings.break))),
        longBreak: Math.max(1, Math.min(90, Math.floor(ws.timerSettings.longBreak))),
        sessionsBeforeLong: Math.max(1, Math.min(10, Math.floor(ws.timerSettings.sessionsBeforeLong))),
      },
      classDone: ws.classDone,
      bookProgress: ws.bookProgress,
      chapterRevisedAt: ws.chapterRevisedAt,
      xpAwardedKeys: ws.xpAwardedKeys,
      updatedAt: serverTimestamp(),
    };
    return isCreate ? { ...base, createdAt: serverTimestamp() } : base;
  }, []);

  // Hydrate & subscribe to Firestore when signed in
  const uid = user?.uid;
  const emailVerified = user?.emailVerified;

  useEffect(() => {
    if (!authReady || !uid || !emailVerified) return;

    let cancelled = false;
    setSyncStatus('syncing');

    const userDocRef = doc(db, 'users', uid);

    const bootstrap = async () => {
      try {
        const snap = await getDoc(userDocRef);
        if (cancelled) return;

        if (!snap.exists()) {
          // First-time cloud setup: seed from current local state
          await setDoc(userDocRef, buildWorkspaceDocPayload(stateRef.current, uid, true));

          // Also push any existing local sessions/items/tests cleanly
          for (const s of stateRef.current.sessions.slice(-50)) {
            await setDoc(doc(db, 'users', uid, 'sessions', s.id), {
              ownerId: uid,
              date: s.date,
              duration: Math.max(1, Math.min(720, Math.floor(s.duration))),
              subject: s.subject,
              type: s.type,
              xpEarned: Math.max(0, Math.min(2000, Math.floor(s.xpEarned))),
              createdAt: serverTimestamp(),
            });
          }
          for (const item of stateRef.current.items.slice(-50)) {
            await setDoc(doc(db, 'users', uid, 'items', item.id), {
              ownerId: uid,
              kind: item.kind,
              subject: item.subject,
              text: item.text.slice(0, 200),
              priority: item.priority,
              createdAt: serverTimestamp(),
            });
          }
          for (const [testId, sc] of Object.entries(stateRef.current.testScores)) {
            const def =
              DEFAULT_TESTS.find((t) => t.id === testId) ||
              stateRef.current.customTests.find((t) => t.id === testId);
            if (def) {
              await setDoc(doc(db, 'users', uid, 'tests', testId), {
                ownerId: uid,
                name: def.name.slice(0, 80),
                date: def.date,
                testType: def.testType,
                phy: clampSubjectScore(sc.phy),
                chem: clampSubjectScore(sc.chem),
                bot: clampSubjectScore(sc.bot),
                zoo: clampSubjectScore(sc.zoo),
                scored: true,
                isCustom: Boolean(def.isCustom),
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            }
          }
        } else {
          // Load subcollections once + merge profile
          const [sessSnap, itemsSnap, testsSnap] = await Promise.all([
            getDocs(
              query(collection(db, 'users', uid, 'sessions'), where('ownerId', '==', uid), limit(200))
            ),
            getDocs(
              query(collection(db, 'users', uid, 'items'), where('ownerId', '==', uid), limit(150))
            ),
            getDocs(
              query(collection(db, 'users', uid, 'tests'), where('ownerId', '==', uid), limit(100))
            ),
          ]);
          if (cancelled) return;

          const sessions: StudySession[] = sessSnap.docs.map((d) => {
            const v = d.data();
            return {
              id: d.id,
              date: v.date,
              duration: v.duration,
              subject: v.subject,
              type: v.type,
              xpEarned: v.xpEarned,
              timestamp: v.createdAt?.toMillis?.() || Date.now(),
            };
          });
          const items: TrackerItem[] = itemsSnap.docs.map((d) => {
            const v = d.data();
            return {
              id: d.id,
              kind: v.kind,
              subject: v.subject,
              text: v.text,
              priority: v.priority,
              createdAt: v.createdAt?.toMillis?.() || Date.now(),
            };
          });
          const testScores: Record<string, TestScore> = {};
          const customTests: ScheduledTest[] = [];
          testsSnap.docs.forEach((d) => {
            const v = d.data();
            if (v.isCustom) {
              customTests.push({
                id: d.id,
                name: v.name,
                date: v.date,
                testType: v.testType,
                isCustom: true,
              });
            }
            if (v.scored) {
              testScores[d.id] = { phy: v.phy, chem: v.chem, bot: v.bot, zoo: v.zoo };
            }
          });

          const d = snap.data();
          skipNextCloudPushRef.current = true;
          setState((prev) => ({
            ...prev,
            xp: d.xp ?? prev.xp,
            streak: d.streak ?? prev.streak,
            streakFreezes: d.streakFreezes ?? prev.streakFreezes,
            lastStudyDate: d.lastStudyDate ?? prev.lastStudyDate,
            lastLoginDate: d.lastLoginDate ?? prev.lastLoginDate,
            themeId: d.themeId ?? prev.themeId,
            autoCycleTheme: d.autoCycleTheme ?? prev.autoCycleTheme,
            equippedTitle: d.equippedTitle ?? prev.equippedTitle,
            equippedBadges: d.equippedBadges ?? prev.equippedBadges,
            purchased: d.purchased ?? prev.purchased,
            timerSettings: d.timerSettings ?? prev.timerSettings,
            classDone: d.classDone ?? prev.classDone,
            bookProgress: d.bookProgress ?? prev.bookProgress,
            chapterRevisedAt: d.chapterRevisedAt ?? prev.chapterRevisedAt,
            xpAwardedKeys: d.xpAwardedKeys ?? prev.xpAwardedKeys,
            sessions,
            items,
            testScores,
            customTests,
          }));
        }

        cloudInitializedRef.current = true;
        setSyncStatus('synced');
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `users/${uid}`);
      }
    };

    void bootstrap();

    const unsubProfile = onSnapshot(
      userDocRef,
      (snap) => {
        if (!cloudInitializedRef.current || !snap.exists() || snap.metadata.hasPendingWrites) return;
        const d = snap.data();
        skipNextCloudPushRef.current = true;
        setState((prev) => ({
          ...prev,
          xp: d.xp ?? prev.xp,
          streak: d.streak ?? prev.streak,
          streakFreezes: d.streakFreezes ?? prev.streakFreezes,
          lastStudyDate: d.lastStudyDate ?? prev.lastStudyDate,
          lastLoginDate: d.lastLoginDate ?? prev.lastLoginDate,
          themeId: d.themeId ?? prev.themeId,
          autoCycleTheme: d.autoCycleTheme ?? prev.autoCycleTheme,
          equippedTitle: d.equippedTitle ?? prev.equippedTitle,
          equippedBadges: d.equippedBadges ?? prev.equippedBadges,
          purchased: d.purchased ?? prev.purchased,
          timerSettings: d.timerSettings ?? prev.timerSettings,
          classDone: d.classDone ?? prev.classDone,
          bookProgress: d.bookProgress ?? prev.bookProgress,
          chapterRevisedAt: d.chapterRevisedAt ?? prev.chapterRevisedAt,
          xpAwardedKeys: d.xpAwardedKeys ?? prev.xpAwardedKeys,
        }));
      },
      (err) => {
        handleFirestoreError(err, OperationType.GET, `users/${uid}`);
      }
    );

    return () => {
      cancelled = true;
      unsubProfile();
    };
  }, [authReady, uid, emailVerified, buildWorkspaceDocPayload]);

  // Debounced sync of profile fields to Firestore (>= 1.2s debounce per quota efficiency)
  const profileSyncFingerprint = useMemo(
    () =>
      JSON.stringify({
        xp: state.xp,
        streak: state.streak,
        streakFreezes: state.streakFreezes,
        lastStudyDate: state.lastStudyDate,
        lastLoginDate: state.lastLoginDate,
        themeId: state.themeId,
        autoCycleTheme: state.autoCycleTheme,
        equippedTitle: state.equippedTitle,
        equippedBadges: state.equippedBadges,
        purchased: state.purchased,
        timerSettings: state.timerSettings,
        classDone: state.classDone,
        bookProgress: state.bookProgress,
        chapterRevisedAt: state.chapterRevisedAt,
        xpAwardedKeys: state.xpAwardedKeys,
      }),
    [state]
  );

  useEffect(() => {
    if (!uid || !emailVerified || !cloudInitializedRef.current) return;
    if (skipNextCloudPushRef.current) {
      skipNextCloudPushRef.current = false;
      return;
    }

    if (debounceTimerRef.current) window.clearTimeout(debounceTimerRef.current);
    debounceTimerRef.current = window.setTimeout(async () => {
      try {
        setSyncStatus('syncing');
        const payload = buildWorkspaceDocPayload(stateRef.current, uid, false);
        const { ownerId: _omit, ...updatePayload } = payload;
        void _omit;
        await updateDoc(doc(db, 'users', uid), updatePayload);
        setSyncStatus('synced');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
      }
    }, 1400);

    return () => {
      if (debounceTimerRef.current) window.clearTimeout(debounceTimerRef.current);
    };
  }, [profileSyncFingerprint, uid, emailVerified, buildWorkspaceDocPayload]);

  // ── Actions ──────────────────────────────────────────────────────
  const signInGoogle = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      notify('Cloud Sync connected');
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Sign-in cancelled';
      notify(msg.includes('popup-closed') ? 'Sign-in cancelled' : 'Could not sign in right now');
    }
  }, [notify]);

  const signOutGoogle = useCallback(async () => {
    await signOut(auth);
    notify('Switched to local mode');
  }, [notify]);

  const selectTheme = useCallback(
    (themeId: string) => {
      if (!isThemeUnlocked(themeId, stateRef.current.purchased)) {
        notify('Unlock this palette in the XP Shop');
        return;
      }
      setState((prev) => ({ ...prev, themeId }));
    },
    [notify]
  );

  const toggleAutoCycleTheme = useCallback(() => {
    setState((prev) => {
      const next = !prev.autoCycleTheme;
      notify(next ? `Auto color-shift enabled (${cycleIntervalSec}s)` : 'Active theme locked');
      return { ...prev, autoCycleTheme: next };
    });
  }, [notify, cycleIntervalSec]);

  const updateTimerSettings = useCallback((settings: TimerSettings) => {
    setState((prev) => ({
      ...prev,
      timerSettings: {
        study: Math.max(1, Math.min(180, Math.round(settings.study) || 90)),
        break: Math.max(1, Math.min(60, Math.round(settings.break) || 15)),
        longBreak: Math.max(1, Math.min(90, Math.round(settings.longBreak) || 30)),
        sessionsBeforeLong: Math.max(1, Math.min(10, Math.round(settings.sessionsBeforeLong) || 4)),
      },
    }));
  }, []);

  const logStudySession = useCallback(
    (durationMinutes: number, subject: StudySubject, type: 'study' | 'break' = 'study') => {
      const cleanMin = Math.max(1, Math.min(720, Math.round(durationMinutes)));
      const dateStr = formatLocalDate();
      const xpEarned = type === 'study' ? calculateStudySessionXp(cleanMin) : 0;
      const newSession: StudySession = {
        id: createSafeId('sess'),
        date: dateStr,
        duration: cleanMin,
        subject,
        type,
        xpEarned,
        timestamp: Date.now(),
      };

      setState((prev) => {
        const streakUpdate =
          type === 'study'
            ? applyStudyStreak(prev, dateStr)
            : { streak: prev.streak, lastStudyDate: prev.lastStudyDate };
        return {
          ...prev,
          xp: prev.xp + xpEarned,
          streak: streakUpdate.streak,
          lastStudyDate: streakUpdate.lastStudyDate,
          sessions: [...prev.sessions, newSession],
        };
      });

      if (type === 'study') {
        notify(`Logged ${cleanMin}m of ${subject}`, `+${xpEarned} XP`);
      }

      if (uid && emailVerified && cloudInitializedRef.current) {
        void setDoc(doc(db, 'users', uid, 'sessions', newSession.id), {
          ownerId: uid,
          date: newSession.date,
          duration: newSession.duration,
          subject: newSession.subject,
          type: newSession.type,
          xpEarned: newSession.xpEarned,
          createdAt: serverTimestamp(),
        }).catch((err) =>
          handleFirestoreError(err, OperationType.CREATE, `users/${uid}/sessions/${newSession.id}`)
        );
      }
    },
    [notify, uid, emailVerified]
  );

  const toggleBookChapter = useCallback(
    (subject: SubjectKey, book: string, chIndex: number) => {
      const key = getBookChapterKey(subject, book, chIndex);
      const awardKey = `book_${key}`;
      setState((prev) => {
        const isDone = Boolean(prev.bookProgress[key]);
        const nextBook = { ...prev.bookProgress };
        if (isDone) {
          delete nextBook[key];
          return { ...prev, bookProgress: nextBook };
        }
        nextBook[key] = true;
        const alreadyAwarded = Boolean(prev.xpAwardedKeys[awardKey]);
        if (!alreadyAwarded) {
          notify('Chapter completed', '+25 XP');
        }
        return {
          ...prev,
          bookProgress: nextBook,
          xp: alreadyAwarded ? prev.xp : prev.xp + 25,
          xpAwardedKeys: alreadyAwarded
            ? prev.xpAwardedKeys
            : { ...prev.xpAwardedKeys, [awardKey]: true },
        };
      });
    },
    [notify]
  );

  const toggleClassChapter = useCallback(
    (subject: SubjectKey, chIndex: number) => {
      const key = `${subject}_${chIndex}`;
      const awardKey = `class_${key}`;
      const today = formatLocalDate();
      setState((prev) => {
        const isDone = Boolean(prev.classDone[key]);
        const nextClass = { ...prev.classDone };
        if (isDone) {
          delete nextClass[key];
          return { ...prev, classDone: nextClass };
        }
        nextClass[key] = true;
        const alreadyAwarded = Boolean(prev.xpAwardedKeys[awardKey]);
        if (!alreadyAwarded) {
          notify('Class completed', '+40 XP');
        }
        return {
          ...prev,
          classDone: nextClass,
          chapterRevisedAt: { ...prev.chapterRevisedAt, [key]: today },
          xp: alreadyAwarded ? prev.xp : prev.xp + 40,
          xpAwardedKeys: alreadyAwarded
            ? prev.xpAwardedKeys
            : { ...prev.xpAwardedKeys, [awardKey]: true },
        };
      });
    },
    [notify]
  );

  const markChapterRevised = useCallback(
    (subject: SubjectKey, chIndex: number) => {
      const key = `${subject}_${chIndex}`;
      const today = formatLocalDate();
      const revAwardKey = `rev_${key}_${today}`;
      setState((prev) => {
        const alreadyToday = Boolean(prev.xpAwardedKeys[revAwardKey]);
        if (!alreadyToday) {
          notify('Marked revised today', '+15 XP');
        } else {
          notify('Revision date updated');
        }
        return {
          ...prev,
          chapterRevisedAt: { ...prev.chapterRevisedAt, [key]: today },
          xp: alreadyToday ? prev.xp : prev.xp + 15,
          xpAwardedKeys: alreadyToday
            ? prev.xpAwardedKeys
            : { ...prev.xpAwardedKeys, [revAwardKey]: true },
        };
      });
    },
    [notify]
  );

  const saveTestScore = useCallback(
    (test: ScheduledTest, score: TestScore) => {
      const cleanScore: TestScore = {
        phy: clampSubjectScore(score.phy),
        chem: clampSubjectScore(score.chem),
        bot: clampSubjectScore(score.bot),
        zoo: clampSubjectScore(score.zoo),
      };
      const awardKey = `test_${test.id}`;
      setState((prev) => {
        const alreadyAwarded = Boolean(prev.xpAwardedKeys[awardKey]);
        if (!alreadyAwarded) {
          notify(`${test.name} score logged`, '+100 XP');
        } else {
          notify(`${test.name} score updated`);
        }
        return {
          ...prev,
          testScores: { ...prev.testScores, [test.id]: cleanScore },
          xp: alreadyAwarded ? prev.xp : prev.xp + 100,
          xpAwardedKeys: alreadyAwarded
            ? prev.xpAwardedKeys
            : { ...prev.xpAwardedKeys, [awardKey]: true },
        };
      });

      if (uid && emailVerified && cloudInitializedRef.current) {
        const ref = doc(db, 'users', uid, 'tests', test.id);
        void getDoc(ref)
          .then((snap) => {
            if (snap.exists()) {
              return updateDoc(ref, {
                phy: cleanScore.phy,
                chem: cleanScore.chem,
                bot: cleanScore.bot,
                zoo: cleanScore.zoo,
                scored: true,
                name: test.name.slice(0, 80),
                date: test.date,
                testType: test.testType,
                updatedAt: serverTimestamp(),
              });
            }
            return setDoc(ref, {
              ownerId: uid,
              name: test.name.slice(0, 80),
              date: test.date,
              testType: test.testType,
              phy: cleanScore.phy,
              chem: cleanScore.chem,
              bot: cleanScore.bot,
              zoo: cleanScore.zoo,
              scored: true,
              isCustom: Boolean(test.isCustom),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          })
          .catch((err) =>
            handleFirestoreError(err, OperationType.WRITE, `users/${uid}/tests/${test.id}`)
          );
      }
    },
    [notify, uid, emailVerified]
  );

  const addCustomTest = useCallback(
    (name: string, date: string, testType: TestType) => {
      const cleanName = name.trim().slice(0, 80);
      if (!cleanName || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
      const newTest: ScheduledTest = {
        id: createSafeId('ctest'),
        name: cleanName,
        date,
        testType,
        isCustom: true,
      };
      setState((prev) => ({
        ...prev,
        customTests: [...prev.customTests, newTest],
      }));
      notify(`Added mock test: ${cleanName}`);

      if (uid && emailVerified && cloudInitializedRef.current) {
        void setDoc(doc(db, 'users', uid, 'tests', newTest.id), {
          ownerId: uid,
          name: newTest.name,
          date: newTest.date,
          testType: newTest.testType,
          phy: 0,
          chem: 0,
          bot: 0,
          zoo: 0,
          scored: false,
          isCustom: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }).catch((err) =>
          handleFirestoreError(err, OperationType.CREATE, `users/${uid}/tests/${newTest.id}`)
        );
      }
    },
    [notify, uid, emailVerified]
  );

  const deleteCustomTest = useCallback(
    (testId: string) => {
      setState((prev) => {
        const nextScores = { ...prev.testScores };
        delete nextScores[testId];
        return {
          ...prev,
          customTests: prev.customTests.filter((t) => t.id !== testId),
          testScores: nextScores,
        };
      });
      notify('Custom test removed');
      if (uid && emailVerified && cloudInitializedRef.current) {
        void deleteDoc(doc(db, 'users', uid, 'tests', testId)).catch((err) =>
          handleFirestoreError(err, OperationType.DELETE, `users/${uid}/tests/${testId}`)
        );
      }
    },
    [notify, uid, emailVerified]
  );

  const addTrackerItem = useCallback(
    (kind: 'backlog' | 'weak', subject: SubjectName, text: string, priority: PriorityLevel) => {
      const clean = text.trim().slice(0, 200);
      if (!clean) return;
      const item: TrackerItem = {
        id: createSafeId(kind === 'backlog' ? 'bl' : 'wk'),
        kind,
        subject,
        text: clean,
        priority,
        createdAt: Date.now(),
      };
      setState((prev) => ({ ...prev, items: [item, ...prev.items] }));
      notify(kind === 'backlog' ? 'Backlog added' : 'Weak area logged');

      if (uid && emailVerified && cloudInitializedRef.current) {
        void setDoc(doc(db, 'users', uid, 'items', item.id), {
          ownerId: uid,
          kind: item.kind,
          subject: item.subject,
          text: item.text,
          priority: item.priority,
          createdAt: serverTimestamp(),
        }).catch((err) =>
          handleFirestoreError(err, OperationType.CREATE, `users/${uid}/items/${item.id}`)
        );
      }
    },
    [notify, uid, emailVerified]
  );

  const clearTrackerItem = useCallback(
    (itemId: string) => {
      const found = stateRef.current.items.find((i) => i.id === itemId);
      if (!found) return;
      // Anti-farming: only award clear XP if item existed for at least 10 seconds
      const ageMs = Date.now() - found.createdAt;
      const xpGain = ageMs >= 10000 ? (found.kind === 'weak' ? 35 : 20) : 0;

      setState((prev) => ({
        ...prev,
        items: prev.items.filter((i) => i.id !== itemId),
        xp: prev.xp + xpGain,
      }));
      if (xpGain > 0) {
        notify(found.kind === 'weak' ? 'Weak area conquered' : 'Backlog cleared', `+${xpGain} XP`);
      } else {
        notify('Item removed');
      }

      if (uid && emailVerified && cloudInitializedRef.current) {
        void deleteDoc(doc(db, 'users', uid, 'items', itemId)).catch((err) =>
          handleFirestoreError(err, OperationType.DELETE, `users/${uid}/items/${itemId}`)
        );
      }
    },
    [notify, uid, emailVerified]
  );

  const buyShopItem = useCallback(
    (itemId: string) => {
      const res = purchaseShopItem(stateRef.current, itemId);
      if (!res.ok) {
        notify(res.reason || 'Purchase unavailable');
        return;
      }
      setState(res.nextState);
      notify('Unlocked & applied!');
    },
    [notify]
  );

  const toggleEquipTitle = useCallback(
    (label: string) => {
      setState((prev) => ({
        ...prev,
        equippedTitle: prev.equippedTitle === label ? '' : label,
      }));
      notify(stateRef.current.equippedTitle === label ? 'Title unequipped' : `Equipped: ${label}`);
    },
    [notify]
  );

  const toggleEquipBadge = useCallback(
    (badgeId: string) => {
      setState((prev) => {
        const exists = prev.equippedBadges.includes(badgeId);
        if (exists) {
          return { ...prev, equippedBadges: prev.equippedBadges.filter((b) => b !== badgeId) };
        }
        if (prev.equippedBadges.length >= 3) {
          notify('You can equip up to 3 badges at once');
          return prev;
        }
        return { ...prev, equippedBadges: [...prev.equippedBadges, badgeId] };
      });
    },
    [notify]
  );

  const exportBackup = useCallback(() => {
    const blob = new Blob([JSON.stringify(stateRef.current, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `synapse-neet-backup-${formatLocalDate()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Backup exported as JSON');
  }, [notify]);

  const importBackup = useCallback(
    (rawJson: string): boolean => {
      const parsed = parseBackupJson(rawJson);
      if (!parsed) {
        notify('Invalid backup file');
        return false;
      }
      setState(parsed);
      notify('Backup restored cleanly');
      return true;
    },
    [notify]
  );

  return {
    state,
    activeTheme,
    unlockedThemes,
    cycleIntervalSec,
    user,
    authReady,
    syncStatus,
    toast,
    signInGoogle,
    signOutGoogle,
    selectTheme,
    toggleAutoCycleTheme,
    setCycleIntervalSec,
    updateTimerSettings,
    logStudySession,
    toggleBookChapter,
    toggleClassChapter,
    markChapterRevised,
    saveTestScore,
    addCustomTest,
    deleteCustomTest,
    addTrackerItem,
    clearTrackerItem,
    buyShopItem,
    toggleEquipTitle,
    toggleEquipBadge,
    exportBackup,
    importBackup,
    notify,
  };
}
