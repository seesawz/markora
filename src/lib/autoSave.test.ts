// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useEditorStore } from "../store/editorStore";
import {
  __resetAutoSaveForTest,
  cancelAutoSave,
  registerAutoSaver,
  saveNowIfEnabled,
  scheduleAutoSave,
} from "./autoSave";

describe("autoSave", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    __resetAutoSaveForTest();
    useEditorStore.setState({ autoSave: true, isDirty: true, currentFilePath: "/tmp/note.md" });
  });

  afterEach(() => {
    vi.useRealTimers();
    __resetAutoSaveForTest();
  });

  function setupSaver() {
    const saver = vi.fn(async () => true);
    registerAutoSaver(saver);
    return saver;
  }

  it("saves after the debounce delay when dirty with a path", () => {
    const saver = setupSaver();
    scheduleAutoSave();
    expect(saver).not.toHaveBeenCalled();
    vi.advanceTimersByTime(2000);
    expect(saver).toHaveBeenCalledTimes(1);
  });

  it("does nothing when auto save is disabled", () => {
    useEditorStore.setState({ autoSave: false });
    const saver = setupSaver();
    scheduleAutoSave();
    vi.advanceTimersByTime(5000);
    expect(saver).not.toHaveBeenCalled();
  });

  it("skips untitled files without a path", () => {
    useEditorStore.setState({ currentFilePath: null });
    const saver = setupSaver();
    scheduleAutoSave();
    vi.advanceTimersByTime(5000);
    expect(saver).not.toHaveBeenCalled();
  });

  it("re-arms the timer on repeated scheduling (debounce while typing)", () => {
    const saver = setupSaver();
    scheduleAutoSave();
    vi.advanceTimersByTime(1500);
    // 用户还在输入:重新调度,定时器从头计时
    scheduleAutoSave();
    vi.advanceTimersByTime(1500);
    expect(saver).not.toHaveBeenCalled();
    vi.advanceTimersByTime(500);
    expect(saver).toHaveBeenCalledTimes(1);
  });

  it("cancelAutoSave prevents the pending save", () => {
    const saver = setupSaver();
    scheduleAutoSave();
    cancelAutoSave();
    vi.advanceTimersByTime(5000);
    expect(saver).not.toHaveBeenCalled();
  });

  it("skips saving when the file is no longer dirty at fire time", () => {
    const saver = setupSaver();
    scheduleAutoSave();
    // 调度后用户手动保存了(dirty 变 false)
    useEditorStore.setState({ isDirty: false });
    vi.advanceTimersByTime(5000);
    expect(saver).not.toHaveBeenCalled();
  });

  it("saveNowIfEnabled saves immediately when enabled and dirty", () => {
    const saver = setupSaver();
    saveNowIfEnabled();
    expect(saver).toHaveBeenCalledTimes(1);
  });

  it("saveNowIfEnabled does nothing when disabled or clean", () => {
    const saver = setupSaver();
    useEditorStore.setState({ autoSave: false });
    saveNowIfEnabled();
    expect(saver).not.toHaveBeenCalled();
    useEditorStore.setState({ autoSave: true, isDirty: false });
    saveNowIfEnabled();
    expect(saver).not.toHaveBeenCalled();
  });

  it("persists the toggle to localStorage", () => {
    useEditorStore.getState().setAutoSave(false);
    expect(localStorage.getItem("markora:autosave")).toBe("0");
    useEditorStore.getState().setAutoSave(true);
    expect(localStorage.getItem("markora:autosave")).toBe("1");
    useEditorStore.getState().setAutoSave(true);
  });
});
