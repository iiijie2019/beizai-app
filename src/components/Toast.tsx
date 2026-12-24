import React from 'react';
import { useAppStore } from '../store/useAppStore';
import GlassToast, { ToastType } from './uilora/GlassToast';

/** 全局轻提示：由 useAppStore().showToast(...) 触发，基于 UILora GlassToast */
export default function Toast() {
  const toast = useAppStore((s) => s.toast);
  const hideToast = useAppStore((s) => s.hideToast);
  const type: ToastType = toast && /失败|错误|无法|抱歉/.test(toast) ? 'error' : 'success';

  return (
    <GlassToast
      visible={!!toast}
      message={toast || ''}
      type={type}
      duration={2200}
      onDismiss={hideToast}
    />
  );
}
