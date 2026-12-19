import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  GoogleAuthProvider,
  OAuthProvider,
  onAuthStateChanged,
  reload,
  signInWithPopup,
} from "firebase/auth";

import { auth } from "../firebase";
import {
  MIN_PASSWORD_LENGTH,
  changeFirebasePassword,
  createFirebaseAccount,
  refreshEmailVerified,
  resendVerificationEmail,
  sendResetEmail,
  signInFirebase,
  sendVerificationTo,
  signOutFirebase,
} from "../firebaseAuthService";
import {
  createProfile,
  readProfileFromServer,
  saveProfileChanges,
} from "../profileStore";

export const AuthContext = createContext(null);

const PENDING_SIGNUP_KEY = "suneth-pending-signup";
const LANGUAGE_KEY = "suneth-lang";
const SUPPORTED_LANGUAGES = new Set(["fr", "en", "es"]);
const PROFILE_TIMEOUT_MS = 15000;

function authError(code, message) {
  const error = new Error(message || code);
  error.code = code;
  return error;
}

function withTimeout(promise, ms = PROFILE_TIMEOUT_MS) {
  let timer;

  const timeout = new Promise((_, reject) => {
    timer = setTimeout(
      () => reject(authError("profile/timeout")),
      ms
    );
  });

  return Promise.race([promise, timeout]).finally(() => {
    clearTimeout(timer);
  });
}

function normalizeEmail(email) {
  return String(email ?? "").trim().toLowerCase();
}

function getPreferredLanguage(explicitLanguage) {
  let candidate = explicitLanguage;

  if (!candidate && typeof window !== "undefined") {
    try {
      candidate = window.localStorage.getItem(LANGUAGE_KEY);
    } catch {
      // Le stockage local est facultatif.
    }
  }

  if (!candidate && typeof document !== "undefined") {
    candidate = document.documentElement.lang;
  }

  if (!candidate && typeof navigator !== "undefined") {
    candidate = navigator.language;
  }

  const shortCode = String(candidate || "fr")
    .slice(0, 2)
    .toLowerCase();

  return SUPPORTED_LANGUAGES.has(shortCode) ? shortCode : "fr";
}

const LOGIN_INVALID_CODES = new Set([
  "auth/invalid-credential",
  "auth/invalid-login-credentials",
  "auth/wrong-password",
  "auth/user-not-found",
]);

function normalizeAuthError(error, context = "generic") {
  const firebaseCode =
    typeof error?.code === "string" ? error.code : "";

  let code = firebaseCode;

  if (context === "login" && LOGIN_INVALID_CODES.has(firebaseCode)) {
    code = "auth/invalid-credential";
  } else if (
    context === "password" &&
    (
      firebaseCode === "auth/invalid-credential" ||
      firebaseCode === "auth/invalid-login-credentials" ||
      firebaseCode === "auth/wrong-password"
    )
  ) {
    code = "auth/wrong-password";
  }

  if (code && !code.includes("/")) {
    code = `firestore/${code}`;
  }

  if (!code) {
    code = "auth/unknown";
  }

  const normalized = new Error(error?.message || code);
  normalized.code = code;
  normalized.firebaseCode = firebaseCode || null;
  normalized.cause = error;

  return normalized;
}

function toAuthUser(firebaseUser) {
  if (!firebaseUser) return null;

  return {
    id: firebaseUser.uid,
    email: normalizeEmail(firebaseUser.email),
    emailVerified: firebaseUser.emailVerified === true,
  };
}

function toPublicUser(firebaseUser, profile) {
  const data = profile ?? {};

  return {
    ...data,
    id: firebaseUser.uid,
    email: normalizeEmail(firebaseUser.email),
    name:
      typeof data.name === "string" && data.name.trim()
        ? data.name
        : firebaseUser.displayName || "",
    type:
      data.type === "entreprises"
        ? "entreprises"
        : "particuliers",
    createdAt: data.createdAt ?? null,
    photo: data.photo ?? null,
  };
}

function hasPasswordProvider(firebaseUser) {
  return Boolean(
    firebaseUser?.providerData?.some(
      (provider) => provider.providerId === "password"
    )
  );
}

/* Compte e-mail + mot de passe dont l'adresse n'est pas encore vérifiée :
   il ne doit pas être connecté au site. */
function needsEmailVerification(firebaseUser) {
  return (
    hasPasswordProvider(firebaseUser) &&
    firebaseUser.emailVerified !== true
  );
}

function readStoredPendingSignup() {
  if (typeof window === "undefined") return null;

  try {
    const raw = window.sessionStorage.getItem(PENDING_SIGNUP_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

function writeStoredPendingSignup(data) {
  if (typeof window === "undefined") return;

  try {
    window.sessionStorage.setItem(
      PENDING_SIGNUP_KEY,
      JSON.stringify(data)
    );
  } catch {
    // Le stockage de secours est facultatif.
  }
}

function clearStoredPendingSignup() {
  if (typeof window === "undefined") return;

  try {
    window.sessionStorage.removeItem(PENDING_SIGNUP_KEY);
  } catch {
    // Ignoré.
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authUser, setAuthUser] = useState(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(null);
  const [profileError, setProfileError] = useState(null);
  const [loggingOut, setLoggingOut] = useState(false);

  const pendingSignupRef = useRef(readStoredPendingSignup());
  const requestRef = useRef(0);

  const profileCacheRef = useRef({
    uid: null,
    data: null,
    promise: null,
  });

  const writeQueueRef = useRef(Promise.resolve());

  /* > 0 pendant une inscription, une connexion ou un renvoi du lien :
     ces fonctions gèrent elles-mêmes les comptes non vérifiés. */
  const verifyFlowRef = useRef(0);

  const clearPendingSignup = useCallback(() => {
    pendingSignupRef.current = null;
    clearStoredPendingSignup();
  }, []);

  const clearPendingSignupIfSame = useCallback(
    (pending) => {
      if (!pending) return;

      const current =
        pendingSignupRef.current ?? readStoredPendingSignup();

      if (
        current &&
        current.uid === pending.uid &&
        normalizeEmail(current.email) ===
          normalizeEmail(pending.email)
      ) {
        clearPendingSignup();
      }
    },
    [clearPendingSignup]
  );

  const loadProfile = useCallback(
    (firebaseUser, { force = false } = {}) => {
      if (!firebaseUser?.uid) {
        return Promise.reject(authError("auth/no-user"));
      }

      const uid = firebaseUser.uid;
      const cached = profileCacheRef.current;

      if (!force && cached.uid === uid) {
        if (cached.data) {
          return Promise.resolve(cached.data);
        }

        if (cached.promise) {
          return cached.promise;
        }
      }

      const promise = withTimeout(
        (async () => {
          const existing = await readProfileFromServer(uid);

          const pending = hasPasswordProvider(firebaseUser)
            ? pendingSignupRef.current ?? readStoredPendingSignup()
            : null;

          const currentEmail = normalizeEmail(firebaseUser.email);

          const pendingUidMatches = Boolean(
            pending?.uid && pending.uid === uid
          );

          const pendingEmailMatches = Boolean(
            pending &&
              !pending.uid &&
              normalizeEmail(pending.email) &&
              normalizeEmail(pending.email) === currentEmail
          );

          const pendingMatches =
            pendingUidMatches || pendingEmailMatches;

          if (existing) {
            if (pendingMatches) {
              clearPendingSignupIfSame(pending);
            }

            return existing;
          }

          if (pendingMatches) {
            if (auth.currentUser?.uid !== uid) {
              throw authError("auth/session-changed");
            }

            const created = await createProfile(uid, {
              name: pending.name,
              type: pending.type,
              language: pending.language,
            });

            clearPendingSignupIfSame(pending);
            return created;
          }

          throw authError(
            "profile/registration-required",
            "L'inscription Suneth doit être terminée."
          );
        })()
      );

      profileCacheRef.current = {
        uid,
        data: null,
        promise,
      };

      promise.then(
        (profile) => {
          if (profileCacheRef.current.promise === promise) {
            profileCacheRef.current = {
              uid,
              data: profile,
              promise: null,
            };
          }
        },
        () => {
          if (profileCacheRef.current.promise === promise) {
            profileCacheRef.current = {
              uid: null,
              data: null,
              promise: null,
            };
          }
        }
      );

      return promise;
    },
    [clearPendingSignupIfSame]
  );

  useEffect(() => {
    const startSession = (firebaseUser, request) => {
      const uid = firebaseUser.uid;

      setAuthUser(toAuthUser(firebaseUser));
      setUser(null);
      setProfileError(null);
      setError(null);
      setReady(false);

      loadProfile(firebaseUser, { force: true })
        .then((profile) => {
          if (
            request !== requestRef.current ||
            auth.currentUser?.uid !== uid
          ) {
            return;
          }

          setUser(toPublicUser(firebaseUser, profile));
          setProfileError(null);
          setError(null);
          setReady(true);
        })
        .catch((err) => {
          if (
            request !== requestRef.current ||
            auth.currentUser?.uid !== uid
          ) {
            return;
          }

          if (import.meta.env.DEV) {
            console.error(
              "[Suneth] Échec du chargement du profil Firestore :",
              err
            );
          }

          const wrapped = normalizeAuthError(err);

          setUser(null);
          setProfileError(wrapped.code);
          setError(wrapped.code);
          setReady(true);
        });
    };

    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      const request = ++requestRef.current;

      if (!firebaseUser) {
        profileCacheRef.current = {
          uid: null,
          data: null,
          promise: null,
        };

        setAuthUser(null);
        setUser(null);
        setProfileError(null);
        setError(null);
        setReady(true);
        return;
      }

      const uid = firebaseUser.uid;

      /* Adresse e-mail non vérifiée : pas de session sur le site.
         On relit d'abord le compte (le lien a pu être ouvert entre-temps),
         puis on déconnecte si l'adresse n'est toujours pas vérifiée. */
      if (needsEmailVerification(firebaseUser)) {
        if (verifyFlowRef.current > 0) return;
        if (auth.currentUser?.uid !== uid) return;

        setAuthUser(null);
        setUser(null);
        setProfileError(null);
        setError(null);
        setReady(false);

        reload(firebaseUser)
          .catch(() => {})
          .then(() => {
            if (
              request !== requestRef.current ||
              auth.currentUser?.uid !== uid
            ) {
              return;
            }

            if (auth.currentUser.emailVerified) {
              startSession(auth.currentUser, request);
              return;
            }

            signOutFirebase().catch(() => setReady(true));
          });

        return;
      }

      /* Connexion sociale : le navigateur peut garder un ancien état
         « non vérifié », on le relit auprès de Firebase. */
      if (!firebaseUser.emailVerified) {
        reload(firebaseUser)
          .then(() => {
            if (
              auth.currentUser?.uid === uid &&
              auth.currentUser.emailVerified
            ) {
              setAuthUser(toAuthUser(auth.currentUser));
            }
          })
          .catch(() => {});
      }

      startSession(firebaseUser, request);
    });

    return () => {
      unsubscribe();
      requestRef.current += 1;
    };
  }, [loadProfile]);

  const retryProfile = useCallback(async () => {
    const firebaseUser = auth.currentUser;
    if (!firebaseUser) return null;

    const uid = firebaseUser.uid;
    const request = ++requestRef.current;

    try {
      const profile = await loadProfile(firebaseUser, {
        force: true,
      });

      if (auth.currentUser?.uid !== uid) {
        throw authError("auth/session-changed");
      }

      const nextUser = toPublicUser(firebaseUser, profile);

      if (request === requestRef.current) {
        setAuthUser(toAuthUser(firebaseUser));
        setUser(nextUser);
        setProfileError(null);
        setError(null);
        setReady(true);
      }

      return nextUser;
    } catch (err) {
      const wrapped = normalizeAuthError(err);

      if (
        request === requestRef.current &&
        auth.currentUser?.uid === uid
      ) {
        setProfileError(wrapped.code);
        setError(wrapped.code);
        setReady(true);
      }

      throw wrapped;
    }
  }, [loadProfile]);

  /*
   * Inscription e-mail + mot de passe :
   * 1. création du compte et du profil,
   * 2. envoi du lien de vérification,
   * 3. déconnexion : le compte ne peut servir qu'après avoir ouvert le lien.
   */
  const signup = useCallback(
    async ({ name, email, password, type, language }) => {
      const cleanName = String(name ?? "").trim();
      const cleanEmail = normalizeEmail(email);
      const cleanType =
        type === "entreprises" ? "entreprises" : "particuliers";
      const cleanLanguage = getPreferredLanguage(language);

      if (String(password ?? "").length < MIN_PASSWORD_LENGTH) {
        throw authError("auth/weak-password");
      }

      const previousPending =
        pendingSignupRef.current ?? readStoredPendingSignup();

      const isRetryingIncompleteSignup = Boolean(
        previousPending?.uid &&
          normalizeEmail(previousPending.email) === cleanEmail
      );

      const pendingBeforeFirebase = {
        uid: isRetryingIncompleteSignup
          ? previousPending.uid
          : null,
        email: cleanEmail,
        name: cleanName,
        type: cleanType,
        language: cleanLanguage,
      };

      pendingSignupRef.current = pendingBeforeFirebase;
      writeStoredPendingSignup(pendingBeforeFirebase);

      verifyFlowRef.current += 1;

      try {
        let firebaseUser;

        try {
          if (isRetryingIncompleteSignup) {
            firebaseUser = await signInFirebase(cleanEmail, password);
          } else {
            firebaseUser = await createFirebaseAccount(
              cleanEmail,
              password
            );
          }
        } catch (err) {
          if (!isRetryingIncompleteSignup) {
            clearPendingSignup();
          }

          throw normalizeAuthError(err, "signup");
        }

        const pendingWithUid = {
          uid: firebaseUser.uid,
          email: cleanEmail,
          name: cleanName,
          type: cleanType,
          language: cleanLanguage,
        };

        pendingSignupRef.current = pendingWithUid;
        writeStoredPendingSignup(pendingWithUid);

        try {
          await loadProfile(firebaseUser, { force: true });
        } catch (err) {
          if (import.meta.env.DEV) {
            console.error(
              "[Suneth] Compte créé, mais profil Firestore indisponible :",
              err
            );
          }

          const wrapped = normalizeAuthError(err, "signup");
          wrapped.signupIncomplete = true;

          /* Le compte reste enregistré : un nouvel essai avec le même
             e-mail et le même mot de passe terminera l'inscription. */
          await signOutFirebase().catch(() => {});
          throw wrapped;
        }

        clearPendingSignup();

        let emailSent = true;

        try {
          await sendVerificationTo(firebaseUser, cleanLanguage);
        } catch (err) {
          if (import.meta.env.DEV) {
            console.error(
              "[Suneth] Envoi de l'e-mail de vérification impossible :",
              err
            );
          }

          emailSent = false;
        }

        await signOutFirebase().catch(() => {});

        requestRef.current += 1;

        profileCacheRef.current = {
          uid: null,
          data: null,
          promise: null,
        };

        setAuthUser(null);
        setUser(null);
        setProfileError(null);
        setError(null);
        setReady(true);

        return {
          needsVerification: true,
          email: cleanEmail,
          emailSent,
        };
      } finally {
        verifyFlowRef.current -= 1;
      }
    },
    [clearPendingSignup, loadProfile]
  );

  const finishSignIn = useCallback(
    async (firebaseUser, context) => {
      const uid = firebaseUser.uid;
      const request = ++requestRef.current;

      setAuthUser(toAuthUser(firebaseUser));
      setUser(null);
      setProfileError(null);
      setError(null);
      setReady(false);

      let profile;

      try {
        profile = await loadProfile(firebaseUser, {
          force: true,
        });
      } catch (err) {
        if (import.meta.env.DEV) {
          console.error(
            "[Suneth] Connexion réussie, mais lecture Firestore en échec :",
            err
          );
        }

        const wrapped = normalizeAuthError(err, context);

        if (
          request === requestRef.current &&
          auth.currentUser?.uid === uid
        ) {
          setAuthUser(toAuthUser(firebaseUser));
          setUser(null);
          setProfileError(wrapped.code);
          setError(wrapped.code);
          setReady(true);
        }

        throw wrapped;
      }

      if (auth.currentUser?.uid !== uid) {
        throw authError("auth/session-changed");
      }

      const nextUser = toPublicUser(firebaseUser, profile);

      if (
        request === requestRef.current &&
        auth.currentUser?.uid === uid
      ) {
        setAuthUser(toAuthUser(firebaseUser));
        setUser(nextUser);
        setProfileError(null);
        setError(null);
        setReady(true);
      }

      return nextUser;
    },
    [loadProfile]
  );

  /* Connexion e-mail + mot de passe : refusée tant que l'adresse n'est pas
     vérifiée (code auth/email-not-verified). */
  const login = useCallback(
    async ({ email, password }) => {
      const cleanEmail = normalizeEmail(email);

      verifyFlowRef.current += 1;

      try {
        let firebaseUser;

        try {
          firebaseUser = await signInFirebase(cleanEmail, password);
        } catch (err) {
          throw normalizeAuthError(err, "login");
        }

        if (needsEmailVerification(firebaseUser)) {
          /* Le lien a peut-être été ouvert depuis le dernier chargement. */
          try {
            await reload(firebaseUser);
          } catch {
            // On se fie à l'état connu.
          }

          if (
            !auth.currentUser ||
            needsEmailVerification(auth.currentUser)
          ) {
            await signOutFirebase().catch(() => {});
            throw authError("auth/email-not-verified");
          }

          firebaseUser = auth.currentUser;
        }

        return await finishSignIn(firebaseUser, "login");
      } finally {
        verifyFlowRef.current -= 1;
      }
    },
    [finishSignIn]
  );

  const signInWithProvider = useCallback(
    async (provider, options = {}) => {
      let firebaseUser;

      try {
        const result = await signInWithPopup(auth, provider);
        firebaseUser = result.user;
      } catch (err) {
        throw normalizeAuthError(err, "login");
      }

      if (!firebaseUser?.uid) {
        throw authError("auth/no-user");
      }

      if (auth.currentUser?.uid !== firebaseUser.uid) {
        throw authError("auth/session-changed");
      }

      if (options.signup === true) {
        const request = ++requestRef.current;

        setAuthUser(toAuthUser(firebaseUser));
        setUser(null);
        setProfileError(null);
        setError(null);
        setReady(false);

        try {
          await createProfile(firebaseUser.uid, {
            name: String(
              options.name ?? firebaseUser.displayName ?? ""
            ).trim(),
            type:
              options.type === "entreprises"
                ? "entreprises"
                : "particuliers",
            language: getPreferredLanguage(options.language),
          });

          if (profileCacheRef.current.uid === firebaseUser.uid) {
            profileCacheRef.current = {
              uid: null,
              data: null,
              promise: null,
            };
          }
        } catch (err) {
          const wrapped = normalizeAuthError(err);

          if (
            request === requestRef.current &&
            auth.currentUser?.uid === firebaseUser.uid
          ) {
            setAuthUser(toAuthUser(firebaseUser));
            setUser(null);
            setProfileError(wrapped.code);
            setError(wrapped.code);
            setReady(true);
          }

          throw wrapped;
        }
      }

      return finishSignIn(
        firebaseUser,
        options.signup === true ? "signup" : "login"
      );
    },
    [finishSignIn]
  );

  const loginWithGoogle = useCallback(
    (options = {}) => {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({
        prompt: "select_account",
      });

      return signInWithProvider(provider, options);
    },
    [signInWithProvider]
  );

  const loginWithApple = useCallback(
    (options = {}) => {
      const provider = new OAuthProvider("apple.com");
      provider.addScope("email");
      provider.addScope("name");

      return signInWithProvider(provider, options);
    },
    [signInWithProvider]
  );

  /*
   * Termine l'inscription d'un compte déjà connecté (ex. Google)
   * qui n'a pas encore de profil Suneth.
   */
  const completeRegistration = useCallback(
    async ({ name, type, language }) => {
      const firebaseUser = auth.currentUser;

      if (!firebaseUser) {
        throw authError("auth/no-user");
      }

      const uid = firebaseUser.uid;

      try {
        await withTimeout(
          createProfile(uid, {
            name:
              String(name ?? "").trim() ||
              firebaseUser.displayName ||
              "",
            type:
              type === "entreprises"
                ? "entreprises"
                : "particuliers",
            language: getPreferredLanguage(language),
          })
        );
      } catch (err) {
        throw normalizeAuthError(err);
      }

      profileCacheRef.current = {
        uid: null,
        data: null,
        promise: null,
      };

      return finishSignIn(firebaseUser, "signup");
    },
    [finishSignIn]
  );

  const logout = useCallback(async () => {
    requestRef.current += 1;

    /* Les pages protégées gardent leur squelette pendant la déconnexion
       au lieu de se vider ou de rediriger vers /connexion. */
    setLoggingOut(true);

    try {
      await signOutFirebase();
    } catch (err) {
      setLoggingOut(false);
      throw normalizeAuthError(err);
    }

    profileCacheRef.current = {
      uid: null,
      data: null,
      promise: null,
    };

    clearPendingSignup();
    setAuthUser(null);
    setUser(null);
    setProfileError(null);
    setError(null);
    setReady(true);

    /* Laisse le temps à la navigation vers l'accueil d'aboutir */
    window.setTimeout(() => setLoggingOut(false), 800);
  }, [clearPendingSignup]);

  const updateProfile = useCallback(
    (fields) => {
      const firebaseUserAtCall = auth.currentUser;

      if (!firebaseUserAtCall) {
        return Promise.reject(authError("auth/no-user"));
      }

      const uid = firebaseUserAtCall.uid;
      const safeFields =
        fields && typeof fields === "object" ? { ...fields } : {};

      const runUpdate = async () => {
        try {
          if (auth.currentUser?.uid !== uid) {
            throw authError("auth/session-changed");
          }

          const base = await loadProfile(firebaseUserAtCall);

          if (auth.currentUser?.uid !== uid) {
            throw authError("auth/session-changed");
          }

          await withTimeout(saveProfileChanges(uid, safeFields));

          const nextProfile = { ...(base ?? {}) };

          for (const [key, value] of Object.entries(safeFields)) {
            if (value === undefined) {
              delete nextProfile[key];
            } else {
              nextProfile[key] = value;
            }
          }

          if (profileCacheRef.current.uid === uid) {
            profileCacheRef.current = {
              uid,
              data: nextProfile,
              promise: null,
            };
          }

          const nextUser = toPublicUser(
            firebaseUserAtCall,
            nextProfile
          );

          if (auth.currentUser?.uid === uid) {
            setUser(nextUser);
            setProfileError(null);
            setError(null);
          }

          return nextUser;
        } catch (err) {
          throw normalizeAuthError(err);
        }
      };

      const queued = writeQueueRef.current
        .catch(() => {})
        .then(runUpdate);

      writeQueueRef.current = queued;
      return queued;
    },
    [loadProfile]
  );

  const changePassword = useCallback(
    async ({ current, next }) => {
      if (String(next ?? "").length < MIN_PASSWORD_LENGTH) {
        throw authError("auth/weak-password");
      }

      const firebaseUser = auth.currentUser;

      if (!firebaseUser) {
        throw authError("auth/no-user");
      }

      const uid = firebaseUser.uid;

      try {
        await changeFirebasePassword(current, next);
      } catch (err) {
        throw normalizeAuthError(err, "password");
      }

      const passwordChangedAt = new Date().toISOString();

      const saveActivity = async () => {
        if (auth.currentUser?.uid !== uid) {
          return false;
        }

        const base = await loadProfile(firebaseUser);

        if (auth.currentUser?.uid !== uid) {
          return false;
        }

        await withTimeout(
          saveProfileChanges(uid, { passwordChangedAt })
        );

        const nextProfile = {
          ...(base ?? {}),
          passwordChangedAt,
        };

        if (profileCacheRef.current.uid === uid) {
          profileCacheRef.current = {
            uid,
            data: nextProfile,
            promise: null,
          };
        }

        if (auth.currentUser?.uid === uid) {
          setUser(toPublicUser(firebaseUser, nextProfile));
        }

        return true;
      };

      const queued = writeQueueRef.current
        .catch(() => {})
        .then(saveActivity);

      writeQueueRef.current = queued;

      try {
        return { activitySaved: await queued };
      } catch {
        return { activitySaved: false };
      }
    },
    [loadProfile]
  );

  const deleteAccount = useCallback(async () => {
    throw authError(
      "auth/delete-disabled",
      "La suppression du compte est temporairement désactivée."
    );
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  /* « Mot de passe oublié » : envoie le lien de réinitialisation.
     Une adresse inconnue donne la même réponse qu'une adresse connue
     (on ne révèle pas quels e-mails ont un compte). */
  const resetPassword = useCallback(async ({ email, language }) => {
    try {
      await sendResetEmail(
        normalizeEmail(email),
        getPreferredLanguage(language)
      );
    } catch (err) {
      if (err?.code === "auth/user-not-found") return;

      throw normalizeAuthError(err, "reset");
    }
  }, []);

  /* Renvoie l'e-mail de vérification.
     - Avec { email, password, language } : pour une personne déconnectée
       (inscription terminée ou connexion refusée). Le mot de passe prouve
       que le compte est bien le sien ; elle est déconnectée aussitôt après.
     - Sans argument : pour le compte actuellement connecté. */
  const resendVerification = useCallback(async (credentials) => {
    if (credentials?.email && credentials?.password) {
      verifyFlowRef.current += 1;

      try {
        let firebaseUser;

        try {
          firebaseUser = await signInFirebase(
            normalizeEmail(credentials.email),
            credentials.password
          );
        } catch (err) {
          throw normalizeAuthError(err, "login");
        }

        try {
          try {
            await reload(firebaseUser);
          } catch {
            // On se fie à l'état connu.
          }

          if (auth.currentUser?.emailVerified === true) {
            return { alreadyVerified: true };
          }

          await sendVerificationTo(
            firebaseUser,
            getPreferredLanguage(credentials.language)
          );

          return { alreadyVerified: false };
        } catch (err) {
          throw normalizeAuthError(err);
        } finally {
          await signOutFirebase().catch(() => {});
        }
      } finally {
        verifyFlowRef.current -= 1;
      }
    }

    try {
      await resendVerificationEmail(
        getPreferredLanguage(credentials?.language)
      );
    } catch (err) {
      throw normalizeAuthError(err);
    }
  }, []);

  /* Pour l'écran « Vérifie ton e-mail » : dit si l'adresse est maintenant
     vérifiée, sans laisser de session ouverte (le mot de passe prouve que
     le compte est bien celui de la personne). */
  const checkSignupVerified = useCallback(async ({ email, password }) => {
    verifyFlowRef.current += 1;

    try {
      let firebaseUser;

      try {
        firebaseUser = await signInFirebase(
          normalizeEmail(email),
          password
        );
      } catch (err) {
        throw normalizeAuthError(err, "login");
      }

      try {
        await reload(firebaseUser);
      } catch {
        // On se fie à l'état connu.
      }

      const verified = auth.currentUser?.emailVerified === true;

      await signOutFirebase().catch(() => {});

      return verified;
    } finally {
      verifyFlowRef.current -= 1;
    }
  }, []);

  /* Relit le compte : true si l'adresse e-mail est maintenant vérifiée */
  const checkEmailVerified = useCallback(async () => {
    try {
      const verified = await refreshEmailVerified();
      const firebaseUser = auth.currentUser;

      if (firebaseUser) {
        setAuthUser(toAuthUser(firebaseUser));
      }

      return verified;
    } catch (err) {
      throw normalizeAuthError(err);
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      authUser,
      ready,
      loggingOut,
      error,
      profileError,
      clearError,
      retryProfile,
      signup,
      login,
      loginWithGoogle,
      loginWithApple,
      completeRegistration,
      logout,
      updateProfile,
      deleteAccount,
      changePassword,
      resendVerification,
      checkSignupVerified,
      checkEmailVerified,
      resetPassword,
    }),
    [
      user,
      authUser,
      ready,
      loggingOut,
      error,
      profileError,
      clearError,
      retryProfile,
      signup,
      login,
      loginWithGoogle,
      loginWithApple,
      completeRegistration,
      logout,
      updateProfile,
      deleteAccount,
      changePassword,
      resendVerification,
      checkSignupVerified,
      checkEmailVerified,
      resetPassword,
    ]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}