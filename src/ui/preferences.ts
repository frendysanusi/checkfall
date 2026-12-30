export function read(key: string) {
  try {
    return localStorage.getItem("checkfall." + key);
  } catch {
    return null;
  }
}
export function save(key: string, value: string) {
  try {
    localStorage.setItem("checkfall." + key, value);
  } catch {
    /* In-memory settings still apply. */
  }
}
