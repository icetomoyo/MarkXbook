// ===== MarkXbook 渲染进程脚本 =====

// marked 库已通过 script 标签加载到全局作用域

// 配置 marked 选项
marked.setOptions({
    gfm: true,  // GitHub 风格 Markdown
    breaks: true  // 允许换行
});

// DOM 元素
const editor = document.getElementById('editor');
const preview = document.getElementById('preview');
const previewPane = document.getElementById('previewPane');
const editorPane = document.getElementById('editorPane');
const editorContainer = document.getElementById('editorContainer');
const tabBar = document.getElementById('tabBar');
const tabAdd = document.getElementById('tabAdd');
const toolbar = document.getElementById('toolbar');
const togglePreview = document.getElementById('togglePreview');
const toggleTheme = document.getElementById('toggleTheme');
const statusFile = document.getElementById('statusFile');
const statusLine = document.getElementById('statusLine');
const statusChars = document.getElementById('statusChars');

// 状态管理
let currentFilePath = null;
let isModified = false;
let currentTabId = 1;
let tabs = new Map();
let previewVisible = true;
let isDarkTheme = false;
let isEditorScrolling = false;
let isPreviewScrolling = false;

// 初始化默认标签页
tabs.set(1, {
    id: 1,
    title: '未命名',
    content: '',
    filePath: null,
    isModified: false
});

// ===== 使用 marked.js 解析 Markdown =====
function parseMarkdown(text) {
    if (!text) return '';
    try {
        return marked.parse(text);
    } catch (e) {
        console.error('Markdown parsing error:', e);
        return '<p>解析错误</p>';
    }
}

// ===== 更新预览 =====
function updatePreview() {
    const content = editor.value;
    preview.innerHTML = parseMarkdown(content);
    updateStatus();
}

// ===== 同步滚动：编辑器 -> 预览 =====
function syncEditorToPreview() {
    if (isPreviewScrolling || !previewVisible) return;
    
    const editorScrollRatio = editor.scrollTop / (editor.scrollHeight - editor.clientHeight);
    const previewMaxScroll = preview.scrollHeight - previewPane.clientHeight;
    
    if (previewMaxScroll > 0) {
        preview.scrollTop = editorScrollRatio * previewMaxScroll;
    }
}

// ===== 同步滚动：预览 -> 编辑器 =====
function syncPreviewToEditor() {
    if (isEditorScrolling || !previewVisible) return;
    
    const previewScrollRatio = preview.scrollTop / (preview.scrollHeight - previewPane.clientHeight);
    const editorMaxScroll = editor.scrollHeight - editor.clientHeight;
    
    if (editorMaxScroll > 0) {
        editor.scrollTop = previewScrollRatio * editorMaxScroll;
    }
}

// 监听编辑器滚动
editor.addEventListener('scroll', () => {
    if (!isEditorScrolling) {
        isEditorScrolling = true;
        syncEditorToPreview();
        setTimeout(() => { isEditorScrolling = false; }, 50);
    }
});

// 监听预览滚动
preview.addEventListener('scroll', () => {
    if (!isPreviewScrolling) {
        isPreviewScrolling = true;
        syncPreviewToEditor();
        setTimeout(() => { isPreviewScrolling = false; }, 50);
    }
});

// ===== 更新状态栏 =====
function updateStatus() {
    const content = editor.value;
    const lines = content.split('\n');
    const cursorPos = editor.selectionStart;
    
    // 计算当前行和列
    let line = 1;
    let col = 1;
    let charCount = 0;
    
    for (let i = 0; i < cursorPos && i < content.length; i++) {
        if (content[i] === '\n') {
            line++;
            col = 1;
        } else {
            col++;
        }
        charCount++;
    }
    
    // 更新状态
    const tab = tabs.get(currentTabId);
    const fileName = tab && tab.filePath ? tab.filePath.split(/[\\/]/).pop() : '未命名';
    const modified = tab && tab.isModified ? ' •' : '';
    
    statusFile.textContent = fileName + modified;
    statusLine.textContent = `行: ${line}, 列: ${col}`;
    statusChars.textContent = `字符: ${content.length}`;
}

// ===== 编辑器事件 =====
editor.addEventListener('input', () => {
    const tab = tabs.get(currentTabId);
    if (tab) {
        tab.content = editor.value;
        tab.isModified = true;
        updateTabTitle(tab);
    }
    updatePreview();
});

editor.addEventListener('keyup', updateStatus);
editor.addEventListener('click', updateStatus);

// ===== 标签页管理 =====
function createNewTab() {
    currentTabId++;
    const newTab = {
        id: currentTabId,
        title: '未命名',
        content: '',
        filePath: null,
        isModified: false
    };
    tabs.set(currentTabId, newTab);
    renderTabs();
    switchTab(currentTabId);
}

function switchTab(tabId) {
    // 保存当前标签页内容
    const currentTab = tabs.get(currentTabId);
    if (currentTab) {
        currentTab.content = editor.value;
    }
    
    // 切换到新标签页
    currentTabId = tabId;
    const tab = tabs.get(tabId);
    if (tab) {
        editor.value = tab.content;
        updateTabTitle(tab);
        updatePreview();
    }
    
    // 更新标签页 UI
    renderTabs();
}

function closeTab(tabId) {
    const tab = tabs.get(tabId);
    
    // 检查是否有未保存的更改
    if (tab && tab.isModified) {
        const fileName = tab.filePath ? tab.filePath.split(/[\\/]/).pop() : '未命名';
        // 使用同步确认对话框
        const confirmed = confirm(`是否保存对 "${fileName}" 的更改?`);
        if (confirmed) {
            // 保存文件
            if (tab.filePath) {
                window.electronAPI.saveFile(tab.content);
            } else {
                // 另存为
                const result = window.electronAPI.saveFileAs(tab.content);
                if (result && result.success) {
                    tab.filePath = result.filePath;
                } else {
                    return; // 用户取消
                }
            }
        }
    }
    
    tabs.delete(tabId);
    
    // 如果关闭的是当前标签页，切换到其他标签
    if (tabId === currentTabId) {
        const remainingTabs = Array.from(tabs.keys());
        if (remainingTabs.length > 0) {
            switchTab(remainingTabs[0]);
        } else {
            // 如果没有标签页了，创建新标签页
            createNewTab();
        }
    } else {
        renderTabs();
    }
}

function updateTabTitle(tab) {
    const title = tab.filePath ? tab.filePath.split(/[\\/]/).pop() : '未命名';
    const modified = tab.isModified ? ' •' : '';
    tab.title = title + modified;
    
    // 更新当前标签显示
    const activeTab = document.querySelector('.tab.active .tab-title');
    if (activeTab) {
        activeTab.textContent = tab.title;
    }
}

function renderTabs() {
    // 清除现有标签
    const existingTabs = tabBar.querySelectorAll('.tab');
    existingTabs.forEach(tab => tab.remove());
    
    // 重新渲染所有标签
    tabs.forEach((tab, id) => {
        const tabEl = document.createElement('div');
        tabEl.className = `tab ${id === currentTabId ? 'active' : ''}`;
        tabEl.dataset.tab = id;
        
        const titleEl = document.createElement('span');
        titleEl.className = 'tab-title';
        titleEl.textContent = tab.title;
        
        const closeEl = document.createElement('span');
        closeEl.className = 'tab-close';
        closeEl.textContent = '×';
        closeEl.title = '关闭';
        
        tabEl.appendChild(titleEl);
        tabEl.appendChild(closeEl);
        
        // 点击标签切换
        tabEl.addEventListener('click', (e) => {
            if (!e.target.classList.contains('tab-close')) {
                switchTab(id);
            }
        });
        
        // 关闭按钮
        closeEl.addEventListener('click', (e) => {
            e.stopPropagation();
            closeTab(id);
        });
        
        tabBar.insertBefore(tabEl, tabAdd);
    });
}

tabAdd.addEventListener('click', createNewTab);

// ===== 工具栏功能 =====
function insertFormat(before, after = '') {
    const start = editor.selectionStart;
    const end = editor.selectionEnd;
    const text = editor.value;
    const selectedText = text.substring(start, end);
    
    const newText = text.substring(0, start) + before + selectedText + after + text.substring(end);
    editor.value = newText;
    
    // 设置光标位置
    const newCursorPos = start + before.length + selectedText.length + after.length;
    editor.setSelectionRange(start + before.length, start + before.length + selectedText.length);
    
    editor.focus();
    updatePreview();
}

function insertLinePrefix(prefix) {
    const start = editor.selectionStart;
    const text = editor.value;
    
    // 找到当前行的起始位置
    let lineStart = start;
    while (lineStart > 0 && text[lineStart - 1] !== '\n') {
        lineStart--;
    }
    
    const newText = text.substring(0, lineStart) + prefix + text.substring(lineStart);
    editor.value = newText;
    
    editor.setSelectionRange(start + prefix.length, start + prefix.length);
    editor.focus();
    updatePreview();
}

toolbar.addEventListener('click', (e) => {
    const btn = e.target.closest('.toolbar-btn');
    if (!btn) return;
    
    const action = btn.dataset.action;
    const start = editor.selectionStart;
    const end = editor.selectionEnd;
    const selectedText = editor.value.substring(start, end);
    
    switch (action) {
        case 'bold':
            insertFormat('**', '**');
            break;
        case 'italic':
            insertFormat('*', '*');
            break;
        case 'strikethrough':
            insertFormat('~~', '~~');
            break;
        case 'h1':
            insertLinePrefix('# ');
            break;
        case 'h2':
            insertLinePrefix('## ');
            break;
        case 'h3':
            insertLinePrefix('### ');
            break;
        case 'h4':
            insertLinePrefix('#### ');
            break;
        case 'h5':
            insertLinePrefix('##### ');
            break;
        case 'h6':
            insertLinePrefix('###### ');
            break;
        case 'link':
            insertFormat('[', '](url)');
            break;
        case 'image':
            insertFormat('![alt](', ')');
            break;
        case 'code':
            if (selectedText.includes('\n')) {
                insertFormat('```\n', '\n```');
            } else {
                insertFormat('`', '`');
            }
            break;
        case 'quote':
            insertLinePrefix('> ');
            break;
        case 'ul':
            insertLinePrefix('- ');
            break;
        case 'ol':
            insertLinePrefix('1. ');
            break;
        case 'task':
            insertLinePrefix('- [ ] ');
            break;
    }
});

// ===== 预览切换 =====
togglePreview.addEventListener('click', () => {
    previewVisible = !previewVisible;
    if (previewVisible) {
        editorContainer.classList.remove('preview-hidden');
    } else {
        editorContainer.classList.add('preview-hidden');
    }
});

// ===== 主题切换 =====
toggleTheme.addEventListener('click', () => {
    isDarkTheme = !isDarkTheme;
    document.documentElement.setAttribute('data-theme', isDarkTheme ? 'dark' : 'light');
    localStorage.setItem('markxbook-theme', isDarkTheme ? 'dark' : 'light');
});

// 加载保存的主题
const savedTheme = localStorage.getItem('markxbook-theme');
if (savedTheme === 'dark') {
    isDarkTheme = true;
    document.documentElement.setAttribute('data-theme', 'dark');
}

// ===== 菜单事件处理 =====
if (window.electronAPI) {
    window.electronAPI.onMenuNew(() => {
        createNewTab();
    });
    
    window.electronAPI.onMenuOpen(async () => {
        const result = await window.electronAPI.openFile();
        if (result) {
            const tab = tabs.get(currentTabId);
            if (tab) {
                tab.content = result.content;
                tab.filePath = result.filePath;
                tab.isModified = false;
                editor.value = result.content;
                updateTabTitle(tab);
                renderTabs();
                updatePreview();
            }
        }
    });
    
    window.electronAPI.onMenuSave(async () => {
        const content = editor.value;
        const tab = tabs.get(currentTabId);
        
        if (tab && tab.filePath) {
            // 保存到已有路径
            const result = await window.electronAPI.saveFile(content);
            if (result.success) {
                tab.isModified = false;
                updateTabTitle(tab);
                renderTabs();
            }
        } else {
            // 没有路径，调用另存为
            const result = await window.electronAPI.saveFileAs(content);
            if (result.success) {
                tab.filePath = result.filePath;
                tab.isModified = false;
                updateTabTitle(tab);
                renderTabs();
            }
        }
    });
    
    window.electronAPI.onMenuSaveAs(async () => {
        const content = editor.value;
        const result = await window.electronAPI.saveFileAs(content);
        if (result.success) {
            const tab = tabs.get(currentTabId);
            if (tab) {
                tab.filePath = result.filePath;
                tab.isModified = false;
                updateTabTitle(tab);
                renderTabs();
            }
        }
    });
}

// ===== 键盘快捷键 =====
document.addEventListener('keydown', async (e) => {
    // Ctrl+N - 新建文件
    if (e.ctrlKey && e.key === 'n') {
        e.preventDefault();
        createNewTab();
    }
    
    // Ctrl+O - 打开文件
    if (e.ctrlKey && e.key === 'o') {
        e.preventDefault();
        const result = await window.electronAPI.openFile();
        if (result) {
            // 检查是否已有未修改的空标签页
            let foundEmptyTab = false;
            for (const [id, tab] of tabs) {
                if (!tab.filePath && !tab.isModified && tab.content === '') {
                    tab.content = result.content;
                    tab.filePath = result.filePath;
                    tab.isModified = false;
                    switchTab(id);
                    foundEmptyTab = true;
                    break;
                }
            }
            
            // 如果没有空标签页，创建新标签页
            if (!foundEmptyTab) {
                createNewTab();
                const tab = tabs.get(currentTabId);
                if (tab) {
                    tab.content = result.content;
                    tab.filePath = result.filePath;
                    tab.isModified = false;
                    editor.value = result.content;
                    updateTabTitle(tab);
                    renderTabs();
                    updatePreview();
                }
            }
        }
    }
    
    // Ctrl+S - 保存文件
    if (e.ctrlKey && e.shiftKey && e.key === 's') {
        e.preventDefault();
        // Ctrl+Shift+S - 另存为
        const content = editor.value;
        const result = await window.electronAPI.saveFileAs(content);
        if (result.success) {
            const tab = tabs.get(currentTabId);
            if (tab) {
                tab.filePath = result.filePath;
                tab.isModified = false;
                updateTabTitle(tab);
                renderTabs();
            }
        }
    } else if (e.ctrlKey && e.key === 's') {
        e.preventDefault();
        // Ctrl+S - 保存
        const content = editor.value;
        const tab = tabs.get(currentTabId);
        
        if (tab && tab.filePath) {
            const result = await window.electronAPI.saveFile(content);
            if (result.success) {
                tab.isModified = false;
                updateTabTitle(tab);
                renderTabs();
            }
        } else {
            // 没有路径，调用另存为
            const result = await window.electronAPI.saveFileAs(content);
            if (result.success) {
                tab.filePath = result.filePath;
                tab.isModified = false;
                updateTabTitle(tab);
                renderTabs();
            }
        }
    }
    
    // Ctrl+B - 粗体
    if (e.ctrlKey && e.key === 'b') {
        e.preventDefault();
        insertFormat('**', '**');
    }
    
    // Ctrl+I - 斜体
    if (e.ctrlKey && e.key === 'i') {
        e.preventDefault();
        insertFormat('*', '*');
    }
});

// ===== 询问是否保存未保存的更改 =====
async function confirmUnsavedChanges(tabId) {
    const tab = tabs.get(tabId);
    if (!tab || !tab.isModified) return true;
    
    const fileName = tab.filePath ? tab.filePath.split(/[\\/]/).pop() : '未命名';
    const result = await window.electronAPI.showConfirmDialog(
        '保存更改?',
        `是否保存对 "${fileName}" 的更改?`
    );
    
    if (result === 0) {
        // 点击"是" - 保存
        const content = tab.content;
        if (tab.filePath) {
            await window.electronAPI.saveFile(content);
        } else {
            const saveResult = await window.electronAPI.saveFileAs(content);
            if (!saveResult.success) return false; // 用户取消
            tab.filePath = saveResult.filePath;
        }
        tab.isModified = false;
        return true;
    } else if (result === 1) {
        // 点击"否" - 不保存
        return true;
    }
    // 点击"取消" - 不关闭
    return false;
}

// ===== 初始化 =====
function init() {
    renderTabs();
    updatePreview();
    editor.focus();
}

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', init);
