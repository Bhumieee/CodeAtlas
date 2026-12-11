const initialState = {
  owner: '',
  repo: '',
  fullName: '',
  loading: false,
  error: null,
  partialErrors: [],
  report: null,
  activeTab: 'snapshot',
  fromCache: false,
  cachedAt: null
};

let state = { ...initialState };
const listeners = new Set();

export function getState() {
  return state;
}

export function setState(patch) {
  state = { ...state, ...patch };
  for (const listener of listeners) {
    listener(state);
  }
}

export function resetState() {
  state = { ...initialState };
  for (const listener of listeners) {
    listener(state);
  }
}

export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
