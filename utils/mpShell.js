/** 壳能力版本：H5 通过 URL 参数 mp_shell 识别，实现新旧壳兼容 */
const MP_SHELL_VERSION = 2

function appendMpShellToPath(path) {
  if (!path) return path
  if (path.includes('mp_shell=')) return path.startsWith('/') ? path : `/${path}`
  const normalized = path.startsWith('/') ? path : `/${path}`
  const sep = normalized.includes('?') ? '&' : '?'
  return `${normalized}${sep}mp_shell=${MP_SHELL_VERSION}`
}

function appendMpShellToUrl(h5Url) {
  if (!h5Url || h5Url.includes('mp_shell=')) return h5Url
  const sep = h5Url.includes('?') ? '&' : '?'
  return `${h5Url}${sep}mp_shell=${MP_SHELL_VERSION}`
}

module.exports = {
  MP_SHELL_VERSION,
  appendMpShellToPath,
  appendMpShellToUrl,
}
