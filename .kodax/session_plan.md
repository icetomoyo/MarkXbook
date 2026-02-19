# Session Plan

**Date**: 2026-02-19
**Feature**: 文件操作功能 - 支持新建、打开、保存文件，实现 .md 文件的读取和写入

## Understanding
This feature implements file operations in the MarkXbook Markdown editor:
- New file (Ctrl+N) - Create a new empty tab
- Open file (Ctrl+O) - Open file dialog and load .md file
- Save file (Ctrl+S) - Save to existing path or prompt for save as
- Save As (Ctrl+Shift+S) - Save to a new path
- Track file path and show unsaved indicator (•)

## Current Issues Found
1. Bug in renderer.js: `window.electronAPI.onMenuSaveAs()` is incorrect - should call `saveFileAs()` directly
2. Keyboard shortcuts for file operations not implemented
3. Unsaved changes warning not implemented when closing tabs or app

## Approach
1. Fix the save function bug in renderer.js
2. Add keyboard event listeners for Ctrl+N, Ctrl+O, Ctrl+S, Ctrl+Shift+S
3. Add IPC handler for close confirmation dialog
4. Add close handler to main process for unsaved changes

## Steps
1. Fix bug: Replace incorrect `onMenuSaveAs()` call with proper `saveFileAs()` call
2. Add keyboard shortcuts in renderer.js
3. Add dialog:showConfirm in main.js for unsaved changes
4. Add window close handler in main.js
5. Test the feature end-to-end

## Considerations
- Need to handle multiple tabs with different file paths
- Must check if content is modified before allowing close
- Use native dialog for confirmation

## Risks
- The current implementation uses per-window currentFilePath, but tabs need per-tab file path
- Already partially addressed in renderer.js with tab.filePath
