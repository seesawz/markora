import { create } from "zustand";

export type Theme = "light" | "dark";
export type Lang = "zh" | "en";

// 自动保存开关,跨会话记住(localStorage,与侧栏状态同一套做法)
function readStoredAutoSave(): boolean {
  try { return localStorage.getItem("markora:autosave") !== "0"; } catch { return true; }
}

interface EditorState {
  // File state
  currentFilePath: string | null;
  currentFileName: string;
  content: string;
  isDirty: boolean;

  // UI state
  theme: Theme;
  lang: Lang;
  focusMode: boolean;
  autoSave: boolean;

  // Editor info
  cursorLine: number;
  cursorColumn: number;
  wordCount: number;
  charCount: number;

  // Actions
  setContent: (content: string) => void;
  setFilePath: (path: string | null, temporaryName?: string) => void;
  setDirty: (dirty: boolean) => void;
  toggleTheme: () => void;
  setTheme: (theme: Theme) => void;
  setLang: (lang: Lang) => void;
  toggleFocusMode: () => void;
  setAutoSave: (autoSave: boolean) => void;
  setCursor: (line: number, column: number) => void;
  updateStats: () => void;
}

export const useEditorStore = create<EditorState>((set, get) => ({
  currentFilePath: null,
  currentFileName: "未命名.md",
  content: "",
  isDirty: false,

  theme: "light",
  lang: "zh",
  focusMode: false,
  autoSave: readStoredAutoSave(),

  cursorLine: 1,
  cursorColumn: 1,
  wordCount: 0,
  charCount: 0,

  setContent: (content) => {
    set({ content, isDirty: true });
    get().updateStats();
  },

  setFilePath: (path, temporaryName) => {
    const fileName = path
      ? path.split(/[\\/]/).pop() || "未命名.md"
      : temporaryName ?? "未命名.md";
    set({ currentFilePath: path, currentFileName: fileName, isDirty: false });
  },

  setDirty: (dirty) => set((s) => (s.isDirty === dirty ? s : { isDirty: dirty })),

  toggleTheme: () => set((s) => ({ theme: s.theme === "light" ? "dark" : "light" })),
  setTheme: (theme) => set({ theme }),

  setLang: (lang) => set({ lang }),

  toggleFocusMode: () => set((s) => ({ focusMode: !s.focusMode })),

  setAutoSave: (autoSave) => {
    try { localStorage.setItem("markora:autosave", autoSave ? "1" : "0"); } catch {}
    set({ autoSave });
  },

  setCursor: (line, column) =>
    set((s) => (s.cursorLine === line && s.cursorColumn === column ? s : { cursorLine: line, cursorColumn: column })),

  updateStats: () => {
    const content = get().content;
    // CJK 字符没有空格分词,每个字算一词;其余按空白分词(Obsidian/Word 习惯)
    const CJK = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uac00-\ud7af]/g;
    const cjk = content.match(CJK)?.length ?? 0;
    const latin = content.replace(CJK, " ").trim();
    const latinWords = latin ? latin.split(/\s+/).length : 0;
    set({ charCount: content.length, wordCount: cjk + latinWords });
  },
}));
