// ===== MarkXbook 渲染进程脚本 =====

// DOM 元素
const editor = document.getElementById('editor');
const preview = document.getElementById('preview');
const previewPane = document.getElementById('previewPane');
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

// 初始化默认标签页
tabs.set(1, {
    id: 1,
    title: '未命名',
    content: '',
    filePath: null,
    isModified: false
});

// ===== 简单的 Markdown 解析器 =====
function parseMarkdown(text) {
    if (!text) return '';
    
    let html = text
        // 转义 HTML 特殊字符
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        
        // 代码块 (先处理代码块，避免其他规则干扰)
        .replace(/```(\w*)\n([\s\S]*?)```/g, '<pre><code class="language-$1">$2</code></pre>')
        
        // 行内代码
        .replace(/`([^`]+)`/g, '<code>$1</code>')
        
        // 标题
        .replace(/^###### (.+)$/gm, '<h6>$1</h6>')
        .replace(/^##### (.+)$/gm, '<h5>$1</h5>')
        .replace(/^#### (.+)$/gm, '<h4>$1</h4>')
        .replace(/^### (.+)$/gm, '<h3>$1</h3>')
        .replace(/^## (.+)$/gm, '<h2>$1</h2>')
        .replace(/^# (.+)$/gm, '<h1>$1</h1>')
        
        // 粗体、斜体、删除线
        .replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>')
        .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.+?)\*/g, '<em>$1</em>')
        .replace(/~~(.+?)~~/g, '<del>$1</del>')
        
        // 链接
        .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank">$1</a>')
        
        // 图片
        .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1">')
        
        // 引用块
        .replace(/^&gt; (.+)$/gm, '<blockquote>$1</blockquote>')
        
        // 水平线
        .replace(/^---$/gm, '<hr>')
        .replace(/^\*\*\*$/gm, '<hr>')
        
        // 无序列表
        .replace(/^[\-\*] (.+)$/gm, '<li>$1</li>')
        
        // 有序列表
        .replace(/^\d+\. (.+)$/gm, '<li>$1</li>')
        
        // 任务列表
        .replace(/^- \[ \] (.+)$/gm, '<li><input type="checkbox" disabled> $1</li>')
        .replace(/^- \[x\] (.+)$/gm, '<li><input type="checkbox" checked disabled> $1</li>')
        
        // 段落
        .replace(/\n\n/g, '</p><p>')
        .replace(/^(.+)$/gm, (match) => {
            if (match.startsWith('<h') || match.startsWith('<p') || 
                match.startsWith('<li') || match.startsWith('<blo') ||
                match.startsWith('<pre') || match.startsWith('<hr') ||
                match.startsWith('<block')) {
                return match;
            }
            return match;
        });
    
    // 包裹在段落标签中
    if (!html.startsWith('<')) {
        html = '<p>' + html + '</p>';
    }
    
    // 修复连续引用块
    html = html.replace(/<\/blockquote>\s*<blockquote>/g, '<br>');
    
    // 修复连续列表项
    html = html.replace(/(<li>.*<\/li>)\s*(<li>)/g, '$1$2');
    
    // 包裹连续的 li 元素
    html = html.replace(/(<li>.*?<\/li>)+/g, (match) => {
        return '<ul>' + match + '</ul>';
    });
    
    return html;
}

// ===== 更新预览 =====
function updatePreview() {
    const content = editor.value;
    preview.innerHTML = parseMarkdown(content);
    updateStatus();
}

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
    if (tab && tab.isModified) {
        // TODO: 确认关闭对话框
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
            const result = await window.electronAPI.saveFile(content);
            if (result.success) {
                tab.isModified = false;
                updateTabTitle(tab);
                renderTabs();
            }
        } else {
            // 调用另存为
            window.electronAPI.onMenuSaveAs();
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

// ===== 初始化 =====
function init() {
    renderTabs();
    updatePreview();
    editor.focus();
}

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', init);
