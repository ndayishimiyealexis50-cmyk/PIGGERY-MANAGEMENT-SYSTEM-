const inFlight = new Set();
const recentRequests = new Map();
const DUPLICATE_WINDOW = 10_000;
const SUBMIT_TIMEOUT = 15_000;

export function showMessage(text, type = 'success') {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('app-toast', {
    detail: { type, text },
  }));
}

function failureMessage(error) {
  if (error?.name === 'SubmitTimeoutError') return 'Slow network. Please try again.';
  if (error?.code === 'auth/wrong-password' || error?.code === 'auth/invalid-credential') {
    return 'Current password is incorrect.';
  }
  if (error?.code === 'auth/too-many-requests') return 'Too many attempts. Try again later.';
  if (error?.code === 'auth/user-not-found') return 'No account found with that email.';
  if (error?.code === 'auth/invalid-email') return 'Invalid email address.';
  if (error?.code === 'permission-denied' || error?.code === 'firestore/permission-denied') {
    return 'No permission to save this record.';
  }
  if ((typeof navigator !== 'undefined' && !navigator.onLine)
    || error?.code === 'offline'
    || error?.code === 'unavailable'
    || error?.code === 'network-request-failed') {
    return 'Offline. Reconnect and try again.';
  }
  return error?.message ? `Save failed: ${error.message}` : 'Save failed. Please try again.';
}

export async function safeSubmit(action, {
  requestKey,
  onSavingChange,
  onFailure,
  successText = 'Saved',
  timeout = SUBMIT_TIMEOUT,
} = {}) {
  if (typeof action !== 'function') throw new TypeError('safeSubmit requires an action.');
  if (!requestKey) throw new TypeError('safeSubmit requires a requestKey.');

  const reportFailure = (message, error) => {
    if (onFailure) onFailure(message, error);
    else showMessage(message, 'error');
  };

  const now = Date.now();
  for (const [key, submittedAt] of recentRequests) {
    if (now - submittedAt >= DUPLICATE_WINDOW) recentRequests.delete(key);
  }
  const recentAt = recentRequests.get(requestKey);
  if (inFlight.has(requestKey)) {
    reportFailure('This request is already being sent.');
    return { ok: false, duplicate: true };
  }
  if (recentAt && now - recentAt < DUPLICATE_WINDOW) {
    reportFailure('This request was already sent. Wait before retrying.');
    return { ok: false, duplicate: true };
  }

  inFlight.add(requestKey);
  recentRequests.set(requestKey, now);
  onSavingChange?.(true);

  let timeoutId;
  let actionPromise;
  let timedOut = false;
  try {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      const error = new Error('Offline');
      error.code = 'offline';
      throw error;
    }

    actionPromise = Promise.resolve().then(action);
    const result = await Promise.race([
      actionPromise,
      new Promise((_, reject) => {
        timeoutId = setTimeout(() => {
          timedOut = true;
          const error = new Error('The request took too long.');
          error.name = 'SubmitTimeoutError';
          reject(error);
        }, timeout);
      }),
    ]);

    showMessage(successText, 'success');
    return { ok: true, value: result };
  } catch (error) {
    console.error('[safeSubmit] Submission failed:', error);
    reportFailure(failureMessage(error), error);
    return { ok: false, error };
  } finally {
    clearTimeout(timeoutId);
    if (timedOut && actionPromise) {
      actionPromise.then(
        () => inFlight.delete(requestKey),
        () => inFlight.delete(requestKey),
      );
    } else {
      inFlight.delete(requestKey);
    }
    onSavingChange?.(false);
  }
}
