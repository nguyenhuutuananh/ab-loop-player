export const APP_VERSION = __APP_VERSION__
export const REPO_URL = 'https://github.com/nguyenhuutuananh/ab-loop-player'
export const releaseUrl = (version = APP_VERSION) => `${REPO_URL}/releases/tag/v${version}`

const KEY = 'abloop.lastVersion'

/**
 * Trả về phiên bản cũ nếu người dùng vừa được cập nhật lên bản mới (chỉ một lần),
 * null nếu là lần đầu mở app hoặc phiên bản không đổi.
 */
export function consumeUpdatedFrom(): string | null {
  try {
    const last = localStorage.getItem(KEY)
    if (last === APP_VERSION) return null
    localStorage.setItem(KEY, APP_VERSION)
    return last
  } catch {
    return null
  }
}
