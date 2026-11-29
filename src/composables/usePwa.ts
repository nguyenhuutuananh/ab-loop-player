import { useRegisterSW } from 'virtual:pwa-register/vue'
import { watch } from 'vue'
import { t } from '../i18n'
import { toast } from '../store'

/** Đăng ký service worker và báo cho người dùng khi app sẵn sàng offline / có bản mới */
export function usePwa() {
  const { offlineReady, needRefresh, updateServiceWorker } = useRegisterSW({
    onRegisteredSW(_url, reg) {
      // Kiểm tra bản mới mỗi giờ cho người dùng để tab mở lâu
      if (reg) setInterval(() => reg.update().catch(() => {}), 60 * 60 * 1000)
    },
  })

  watch(offlineReady, (ready) => {
    if (ready) toast(t('pwa.offlineReady'), 'success')
  })

  watch(needRefresh, (need) => {
    if (need) toast(t('pwa.needRefresh'), 'info', { label: t('pwa.reload'), run: () => updateServiceWorker(true) })
  })
}
