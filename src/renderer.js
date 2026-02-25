// ===== MarkXbook 渲染进程脚本 =====

// marked 库已通过 script 标签加载到全局作用域
// CodeMirror 已通过 script 标签加载到全局作用域
// highlight.js 已通过 script 标签加载到全局作用域

// 配置 marked 选项
marked.setOptions({
    gfm: true,  // GitHub 风格 Markdown
    breaks: true  // 允许换行
});

// 自定义渲染器来处理代码高亮
const renderer = new marked.Renderer();
renderer.code = function(code, language) {
    // 使用 highlight.js 进行代码高亮
    if (language && hljs.getLanguage(language)) {
        try {
            const highlighted = hljs.highlight(code, { language: language }).value;
            return `<pre><code class="hljs language-${language}">${highlighted}</code></pre>`;
        } catch (e) {
            console.error('Highlight error:', e);
        }
    }
    // 如果没有指定语言或无法识别，使用自动检测
    try {
        const highlighted = hljs.highlightAuto(code).value;
        return `<pre><code class="hljs">${highlighted}</code></pre>`;
    } catch (e) {
        return `<pre><code>${code}</code></pre>`;
    }
};

marked.use({ renderer: renderer });

// DOM 元素
const editorElement = document.getElementById('editor');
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

// CodeMirror 编辑器实例
let editor = null;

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

// ===== 初始化 CodeMirror 编辑器 =====
function initEditor() {
    // 获取主题
    const theme = isDarkTheme ? 'material-darker' : 'mdn-like';
    
    editor = CodeMirror(editorElement, {
        value: '',
        mode: 'markdown',
        theme: theme,
        lineNumbers: true,
        lineWrapping: true,
        styleActiveLine: true,
        styleActiveSelected: true,
        autoCloseBrackets: true,
        matchBrackets: true,
        indentUnit: 4,
        tabSize: 4,
        indentWithTabs: false,
        extraKeys: {
            'Ctrl-B': function() {
                insertFormat('**', '**');
            },
            'Ctrl-I': function() {
                insertFormat('*', '*');
            },
            'Ctrl-N': function() {
                createNewTab();
            },
            'Ctrl-S': function() {
                saveCurrentFile();
            },
            'Ctrl-O': function() {
                openFile();
            }
        }
    });
    
    // 监听内容变化
    editor.on('change', function(cm) {
        const tab = tabs.get(currentTabId);
        if (tab) {
            tab.content = cm.getValue();
            tab.isModified = true;
            updateTabTitle(tab);
        }
        updatePreview();
    });
    
    // 监听光标移动
    editor.on('cursorActivity', function() {
        updateStatus();
    });
    
    // 监听滚动
    editor.on('scroll', function() {
        if (!isEditorScrolling) {
            isEditorScrolling = true;
            syncEditorToPreview();
            setTimeout(() => { isEditorScrolling = false; }, 50);
        }
    });
    
    console.log('CodeMirror 编辑器已初始化');
}

// ===== 保存当前文件 =====
async function saveCurrentFile() {
    const content = editor.getValue();
    const tab = tabs.get(currentTabId);
    
    if (tab && tab.filePath) {
        const result = await window.electronAPI.saveFile(content);
        if (result.success) {
            tab.isModified = false;
            updateTabTitle(tab);
            renderTabs();
        }
    } else {
        const result = await window.electronAPI.saveFileAs(content);
        if (result.success) {
            tab.filePath = result.filePath;
            tab.isModified = false;
            updateTabTitle(tab);
            renderTabs();
        }
    }
}

// ===== 打开文件 =====
async function openFile() {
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
        
        if (!foundEmptyTab) {
            createNewTab();
            const tab = tabs.get(currentTabId);
            if (tab) {
                tab.content = result.content;
                tab.filePath = result.filePath;
                tab.isModified = false;
                editor.setValue(result.content);
                updateTabTitle(tab);
                renderTabs();
                updatePreview();
            }
        }
    }
}

// ===== 使用 marked.js 解析 Markdown =====
function parseMarkdown(text) {
    if (!text) return '';
    try {
        // 预处理：将 - [ ] 转换为临时标记
        // 只有 - [ ] 后有空格的内容才转换
        let processed = text.replace(/^(\s*)-\s+\[\s*\]\s+$/gm, '$1- [TASK_EMPTY]');
        let processed2 = processed.replace(/^(\s*)-\s+\[[ xX]\]\s+$/gm, '$1- [TASK_CHECKED]');
        
        let html = marked.parse(processed2);
        
        // 后处理：修复任务列表样式
        // 1. 转换空的 [TASK_EMPTY] 或 [TASK_CHECKED] 为 checkbox
        html = html.replace(/<li>\[TASK_EMPTY\]<\/li>/g, '<li class="task-list-item"><input type="checkbox" disabled=""> </li>');
        html = html.replace(/<li>\[TASK_CHECKED\]<\/li>/g, '<li class="task-list-item"><input type="checkbox" checked disabled=""> </li>');
        
        // 2. 修复有内容的任务列表项 (marked 已识别为 checkbox 的情况)
        html = html.replace(/<li>(<input[^>]*>) ([^<]+)<\/li>/g, '<li class="task-list-item">$1 $2</li>');
        
        return html;
    } catch (e) {
        console.error('Markdown parsing error:', e);
        return '<p>解析错误</p>';
    }
}

// ===== 更新预览 =====
function updatePreview() {
    const content = editor.getValue();
    preview.innerHTML = parseMarkdown(content);
    
    // 为任务列表添加类名，便于样式控制
    const taskLists = preview.querySelectorAll('ul li input[type="checkbox"]');
    taskLists.forEach(checkbox => {
        const li = checkbox.closest('li');
        if (li) {
            li.classList.add('task-list-item');
        }
        const ul = li?.parentElement;
        if (ul && ul.tagName === 'UL') {
            ul.classList.add('task-list');
        }
    });
    
    updateStatus();
}

// ===== 同步滚动：编辑器 -> 预览 =====
function syncEditorToPreview() {
    if (isPreviewScrolling || !previewVisible) return;
    
    const editorScrollInfo = editor.getScrollInfo();
    const editorScrollRatio = editorScrollInfo.top / (editorScrollInfo.height - editorScrollInfo.clientHeight);
    const previewMaxScroll = preview.scrollHeight - previewPane.clientHeight;
    
    if (previewMaxScroll > 0) {
        preview.scrollTop = editorScrollRatio * previewMaxScroll;
    }
}

// ===== 同步滚动：预览 -> 编辑器 =====
function syncPreviewToEditor() {
    if (isEditorScrolling || !previewVisible) return;
    
    const previewScrollRatio = preview.scrollTop / (preview.scrollHeight - previewPane.clientHeight);
    const editorScrollInfo = editor.getScrollInfo();
    const editorMaxScroll = editorScrollInfo.height - editorScrollInfo.clientHeight;
    
    if (editorMaxScroll > 0) {
        editor.scrollTo(null, previewScrollRatio * editorMaxScroll);
    }
}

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
    const content = editor.getValue();
    const cursor = editor.getCursor();
    
    const line = cursor.line + 1;
    const col = cursor.ch + 1;
    const charCount = content.length;
    
    // 更新状态
    const tab = tabs.get(currentTabId);
    const fileName = tab && tab.filePath ? tab.filePath.split(/[\\/]/).pop() : '未命名';
    const modified = tab && tab.isModified ? ' •' : '';
    
    statusFile.textContent = fileName + modified;
    statusLine.textContent = `行: ${line}, 列: ${col}`;
    statusChars.textContent = `字符: ${charCount}`;
}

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
    // 只有当切换到不同标签页时才保存当前内容
    if (tabId !== currentTabId) {
        const currentTab = tabs.get(currentTabId);
        if (currentTab) {
            currentTab.content = editor.getValue();
        }
    }
    
    // 切换到新标签页
    currentTabId = tabId;
    const tab = tabs.get(tabId);
    if (tab) {
        editor.setValue(tab.content);
        updateTabTitle(tab);
        updatePreview();
    }
    
    // 更新标签页 UI
    renderTabs();
}

async function closeTab(tabId) {
    const tab = tabs.get(tabId);
    
    // 检查是否有未保存的更改
    if (tab && tab.isModified) {
        const fileName = tab.filePath ? tab.filePath.split(/[\\/]/).pop() : '未命名';
        
        // 使用同步 confirm 对话框
        const confirmed = confirm(`是否保存对 "${fileName}" 的更改?`);
        if (confirmed) {
            // 保存文件
            if (tab.filePath) {
                await window.electronAPI.saveFile(tab.content);
            } else {
                const result = await window.electronAPI.saveFileAs(tab.content);
                if (result && result.success) {
                    tab.filePath = result.filePath;
                } else {
                    // 用户取消了保存，继续关闭
                }
            }
        }
    }
    
    tabs.delete(tabId);
    
    if (tabId === currentTabId) {
        const remainingTabs = Array.from(tabs.keys());
        if (remainingTabs.length > 0) {
            switchTab(remainingTabs[0]);
        } else {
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
    
    const activeTab = document.querySelector('.tab.active .tab-title');
    if (activeTab) {
        activeTab.textContent = tab.title;
    }
}

function renderTabs() {
    const existingTabs = tabBar.querySelectorAll('.tab');
    existingTabs.forEach(tab => tab.remove());
    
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
        
        tabEl.addEventListener('click', (e) => {
            if (!e.target.classList.contains('tab-close')) {
                switchTab(id);
            }
        });
        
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
    const start = editor.getCursor('start');
    const end = editor.getCursor('end');
    const selectedText = editor.getSelection();
    
    editor.replaceSelection(before + selectedText + after);
    
    // 设置光标位置
    if (selectedText) {
        editor.setCursor({
            line: start.line,
            ch: start.ch + before.length
        });
    }
    
    editor.focus();
    updatePreview();
}

function insertLinePrefix(prefix) {
    const cursor = editor.getCursor();
    const line = editor.getLine(cursor.line);
    
    editor.replaceRange(prefix + line, { line: cursor.line, ch: 0 }, { line: cursor.line, ch: line.length });
    
    editor.setCursor({
        line: cursor.line,
        ch: cursor.ch + prefix.length
    });
    
    editor.focus();
    updatePreview();
}

toolbar.addEventListener('click', (e) => {
    const btn = e.target.closest('.toolbar-btn');
    if (!btn) return;
    
    const action = btn.dataset.action;
    const start = editor.getCursor('start');
    const end = editor.getCursor('end');
    const selectedText = editor.getSelection();
    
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
function updateEditorTheme() {
    if (!editor) return;
    
    const theme = isDarkTheme ? 'material-darker' : 'mdn-like';
    editor.setOption('theme', theme);
    
    // 更新 highlight.js 主题
    const previewCodeBlocks = preview.querySelectorAll('pre code');
    previewCodeBlocks.forEach(block => {
        if (isDarkTheme) {
            block.classList.add('hljs-dark');
            block.classList.remove('hljs-light');
        } else {
            block.classList.add('hljs-light');
            block.classList.remove('hljs-dark');
        }
    });
}

toggleTheme.addEventListener('click', () => {
    isDarkTheme = !isDarkTheme;
    document.documentElement.setAttribute('data-theme', isDarkTheme ? 'dark' : 'light');
    localStorage.setItem('markxbook-theme', isDarkTheme ? 'dark' : 'light');
    updateEditorTheme();
});

// 加载保存的主题
const savedTheme = localStorage.getItem('markxbook-theme');
if (savedTheme === 'dark') {
    isDarkTheme = true;
    document.documentElement.setAttribute('data-theme', 'dark');
}

// ===== 生成导出的 HTML =====
function generateExportHtml(title, htmlContent) {
    return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${title}</title>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/styles/github.min.css">
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Microsoft YaHei', sans-serif;
            font-size: 16px; line-height: 1.8; color: #333; background: #fff; padding: 40px 60px;
        }
        h1 { font-size: 2em; margin: 1em 0 0.5em; padding-bottom: 0.3em; border-bottom: 2px solid #e8e8e8; }
        h2 { font-size: 1.5em; margin: 1.2em 0 0.5em; padding-bottom: 0.3em; border-bottom: 1px solid #e8e8e8; }
        h3 { font-size: 1.25em; margin: 1em 0 0.5em; }
        p { margin: 1em 0; }
        a { color: #2196F3; }
        code { background: #f4f4f4; padding: 2px 6px; border-radius: 3px; font-family: Consolas, monospace; }
        pre { background: #f4f4f4; padding: 16px; border-radius: 6px; overflow-x: auto; margin: 1em 0; }
        pre code { background: none; padding: 0; }
        blockquote { border-left: 4px solid #ddd; padding-left: 16px; margin: 1em 0; color: #666; }
        ul, ol { padding-left: 2em; margin: 1em 0; }
        table { border-collapse: collapse; width: 100%; margin: 1em 0; }
        th, td { border: 1px solid #e8e8e8; padding: 8px 12px; }
        img { max-width: 100%; }
    </style>
</head>
<body><div class="markdown-body">${htmlContent}</div></body>
</html>`;
}

// ===== 菜单事件处理 =====
if (window.electronAPI) {
    window.electronAPI.onMenuNew(() => {
        createNewTab();
    });
    
    window.electronAPI.onMenuOpen(async () => {
        await openFile();
    });
    
    window.electronAPI.onMenuSave(async () => {
        await saveCurrentFile();
    });
    
    window.electronAPI.onMenuSaveAs(async () => {
        const content = editor.getValue();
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
    
    // 导出为 HTML
    window.electronAPI.onMenuExportHtml(async () => {
        const markdownContent = editor.getValue();
        const htmlContent = parseMarkdown(markdownContent);
        const tab = tabs.get(currentTabId);
        const fileName = tab && tab.filePath ? tab.filePath.split(/[\\/]/).pop() : '未命名';
        
        const fullHtml = generateExportHtml(fileName, htmlContent);
        const result = await window.electronAPI.exportHtml(fullHtml, fileName);
        if (result.success) {
            console.log('HTML 导出成功:', result.filePath);
        }
    });
    
    // 导出为 PDF
    window.electronAPI.onMenuExportPdf(async () => {
        const markdownContent = editor.getValue();
        const htmlContent = parseMarkdown(markdownContent);
        const tab = tabs.get(currentTabId);
        const fileName = tab && tab.filePath ? tab.filePath.split(/[\\/]/).pop() : '未命名';
        
        const printWindow = window.open('', '_blank');
        if (printWindow) {
            const fullHtml = generateExportHtml(fileName, htmlContent);
            printWindow.document.write(fullHtml);
            printWindow.document.close();
            
            printWindow.onload = () => {
                printWindow.print();
                setTimeout(() => { printWindow.close(); }, 1000);
            };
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
        await openFile();
    }
    
    // Ctrl+S - 保存
    if (e.ctrlKey && e.key === 's' && !e.shiftKey) {
        e.preventDefault();
        await saveCurrentFile();
    }
    
    // Ctrl+Shift+S - 另存为
    if (e.ctrlKey && e.shiftKey && e.key === 's') {
        e.preventDefault();
        const content = editor.getValue();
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
    }
    
    // Ctrl+E - 导出 HTML
    if (e.ctrlKey && e.key === 'e' && !e.shiftKey) {
        e.preventDefault();
        const markdownContent = editor.getValue();
        const htmlContent = parseMarkdown(markdownContent);
        const tab = tabs.get(currentTabId);
        const fileName = tab && tab.filePath ? tab.filePath.split(/[\\/]/).pop() : '未命名';
        
        const fullHtml = generateExportHtml(fileName, htmlContent);
        const result = await window.electronAPI.exportHtml(fullHtml, fileName);
        if (result.success) {
            console.log('HTML 导出成功:', result.filePath);
        }
    }
    
    // Ctrl+Shift+E - 导出 PDF
    if (e.ctrlKey && e.shiftKey && e.key === 'e') {
        e.preventDefault();
        const markdownContent = editor.getValue();
        const htmlContent = parseMarkdown(markdownContent);
        const tab = tabs.get(currentTabId);
        const fileName = tab && tab.filePath ? tab.filePath.split(/[\\/]/).pop() : '未命名';
        
        const printWindow = window.open('', '_blank');
        if (printWindow) {
            const fullHtml = generateExportHtml(fileName, htmlContent);
            printWindow.document.write(fullHtml);
            printWindow.document.close();
            
            printWindow.onload = () => {
                printWindow.print();
                setTimeout(() => { printWindow.close(); }, 1000);
            };
        }
    }
});

// ===== 分隔栏拖动 =====
const resizer = document.getElementById('resizer');

let isResizing = false;

resizer.addEventListener('mousedown', (e) => {
    isResizing = true;
    resizer.classList.add('active');
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
});

document.addEventListener('mousemove', (e) => {
    if (!isResizing) return;
    
    const containerRect = editorContainer.getBoundingClientRect();
    const newWidth = e.clientX - containerRect.left;
    const containerWidth = containerRect.width;
    
    // 限制最小和最大宽度
    const minWidth = 200;
    const maxWidth = containerWidth - 200;
    
    if (newWidth >= minWidth && newWidth <= maxWidth) {
        editorPane.style.flex = 'none';
        editorPane.style.width = newWidth + 'px';
        previewPane.style.flex = '1';
    }
});

document.addEventListener('mouseup', () => {
    if (isResizing) {
        isResizing = false;
        resizer.classList.remove('active');
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
    }
});

// ===== 初始化 =====
function init() {
    initEditor();
    
    // 加载初始内容
    const tab = tabs.get(currentTabId);
    if (tab) {
        editor.setValue(tab.content);
    }
    
    renderTabs();
    updatePreview();
    editor.focus();
}

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', init);
