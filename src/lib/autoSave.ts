import { useEditorStore } from "../store/editorStore";

// 自动保存:停止输入约 2 秒后写盘(Typora/Obsidian 式)。
// 只对已有路径的文件生效;未命名文件仍走手动保存(自动保存不应弹出对话框打断输入)。

const AUTO_SAVE_DELAY_MS = 2000;

let timer: number | null = null;
let saver: (() => Promise<boolean>) | null = null;

/** App 挂载时注册真正的保存实现(App.tsx 的 saveImpl,避免循环依赖) */
export function registerAutoSaver(fn: () => Promise<boolean>): void {
  saver = fn;
}

export function cancelAutoSave(): void {
  if (timer !== null) {
    window.clearTimeout(timer);
    timer = null;
  }
}

/** 编辑产生新内容后调用;连续输入会不断重置定时器,停止输入 delay 毫秒后落盘 */
export function scheduleAutoSave(delayMs: number = AUTO_SAVE_DELAY_MS): void {
  if (!useEditorStore.getState().autoSave) return;
  cancelAutoSave();
  timer = window.setTimeout(() => {
    timer = null;
    // 触发时再核对一次:期间可能已切走标签、手动保存或关闭开关
    const { isDirty, currentFilePath } = useEditorStore.getState();
    if (isDirty && currentFilePath) void saver?.();
  }, delayMs);
}

/** 失焦即存(Typora 行为):窗口失去焦点时,若有未保存修改立即落盘 */
export function saveNowIfEnabled(): void {
  const { autoSave, isDirty, currentFilePath } = useEditorStore.getState();
  if (autoSave && isDirty && currentFilePath) void saver?.();
}

/** 仅供测试:重置模块内部状态 */
export function __resetAutoSaveForTest(): void {
  cancelAutoSave();
  saver = null;
}
