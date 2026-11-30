/**
 * Cuộn phần tử vào khung nhìn của danh sách chứa nó ([data-scroll-list]),
 * không kéo theo cả trang như scrollIntoView (quan trọng ở bố cục 1 cột).
 */
export function scrollIntoList(el: Element | null) {
  const box = el?.closest<HTMLElement>('[data-scroll-list]')
  if (!el || !box || !box.offsetParent) return
  const r = el.getBoundingClientRect()
  const b = box.getBoundingClientRect()
  if (r.top < b.top) box.scrollBy({ top: r.top - b.top - 4, behavior: 'smooth' })
  else if (r.bottom > b.bottom) box.scrollBy({ top: r.bottom - b.bottom + 4, behavior: 'smooth' })
}
