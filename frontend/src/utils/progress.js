// Kept apart from the loaders so the loading bar can show before the 3D engine has been downloaded.
const listeners = new Set()
export const onProgress = fn => { listeners.add(fn); return () => listeners.delete(fn) }
export const report = (done, asked) => listeners.forEach(f => f(done, asked))
