/**
 * MarkXbook 功能测试 - 使用 Electron 的 spectron 或者直接测试
 * 运行方式: node test/functional.js
 */

const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

// 项目根目录
const PROJECT_ROOT = path.join(__dirname, '..');

// 测试结果
let testsPassed = 0;
let testsFailed = 0;

// 颜色输出
const colors = {
    reset: '\x1b[0m',
    green: '\x1b[32m',
    red: '\x1b[31m',
    yellow: '\x1b[33m',
    blue: '\x1b[34m'
};

function log(msg, color = 'reset') {
    console.log(`${colors[color]}${msg}${colors.reset}`);
}

function test(name, condition, errorMsg = '') {
    if (condition) {
        log(`  ✓ ${name}`, 'green');
        testsPassed++;
    } else {
        log(`  ✗ ${name}`, 'red');
        if (errorMsg) log(`    → ${errorMsg}`, 'yellow');
        testsFailed++;
    }
}

// ==================== 测试用例 ====================

function testMarkdownParser() {
    log('\n【Markdown 解析器测试】', 'blue');
    
    const rendererPath = path.join(PROJECT_ROOT, 'src', 'renderer.js');
    const content = fs.readFileSync(rendererPath, 'utf-8');
    
    // 测试1: 检查 marked 配置
    test('marked 已配置 gfm', content.includes('gfm: true'));
    test('marked 已配置 breaks', content.includes('breaks: true'));
    
    // 测试2: 检查自定义渲染器
    test('使用自定义 Renderer', content.includes('const renderer = new marked.Renderer()'));
    test('Renderer 包含 code 方法', content.includes('renderer.code = function'));
    
    // 测试3: 检查 hljs 集成
    test('集成 highlight.js', content.includes('hljs.highlight'));
    test('支持多语言高亮', content.includes('hljs.getLanguage'));
    
    // 测试4: 检查 marked.use 调用
    test('使用 marked.use()', content.includes('marked.use('));
}

function testEditorConfiguration() {
    log('\n【编辑器配置测试】', 'blue');
    
    const rendererPath = path.join(PROJECT_ROOT, 'src', 'renderer.js');
    const content = fs.readFileSync(rendererPath, 'utf-8');
    
    // 测试1: CodeMirror 选项
    test('配置了 markdown 模式', content.includes("mode: 'markdown'"));
    test('配置了行号', content.includes('lineNumbers: true'));
    test('配置了自动换行', content.includes('lineWrapping: true'));
    test('配置了高亮当前行', content.includes('styleActiveLine: true'));
    test('配置了自动闭合括号', content.includes('autoCloseBrackets: true'));
    test('配置了括号匹配', content.includes('matchBrackets: true'));
    test('配置了缩进单位', content.includes('indentUnit: 4'));
    
    // 测试2: 快捷键配置
    test('配置了 Ctrl+B 粗体', content.includes("'Ctrl-B'"));
    test('配置了 Ctrl+I 斜体', content.includes("'Ctrl-I'"));
    test('配置了 Ctrl+N 新建', content.includes("'Ctrl-N'"));
    test('配置了 Ctrl+S 保存', content.includes("'Ctrl-S'"));
    test('配置了 Ctrl+O 打开', content.includes("'Ctrl-O'"));
}

function testMenuDefinition() {
    log('\n【菜单定义测试】', 'blue');
    
    const mainPath = path.join(PROJECT_ROOT, 'src', 'main.js');
    const content = fs.readFileSync(mainPath, 'utf-8');
    
    // 测试1: 菜单项
    test('定义了"文件"菜单', content.includes("label: '文件'"));
    test('定义了"编辑"菜单', content.includes("label: '编辑'"));
    test('定义了"视图"菜单', content.includes("label: '视图'"));
    test('定义了"帮助"菜单', content.includes("label: '帮助'"));
    
    // 测试2: 文件菜单子项
    test('定义了"新建"菜单项', content.includes("label: '新建'"));
    test('定义了"打开"菜单项', content.includes("label: '打开'"));
    test('定义了"保存"菜单项', content.includes("label: '保存'"));
    test('定义了"另存为"菜单项', content.includes("label: '另存为'"));
    test('定义了"导出"菜单项', content.includes("label: '导出'"));
    test('定义了"退出"菜单项', content.includes("label: '退出'"));
    
    // 测试3: 快捷键定义
    test('新建快捷键 Ctrl+N', content.includes("accelerator: 'CmdOrCtrl+N'"));
    test('打开快捷键 Ctrl+O', content.includes("accelerator: 'CmdOrCtrl+O'"));
    test('保存快捷键 Ctrl+S', content.includes("accelerator: 'CmdOrCtrl+S'"));
}

function testToolbarButtons() {
    log('\n【工具栏按钮测试】', 'blue');
    
    const htmlPath = path.join(PROJECT_ROOT, 'src', 'index.html');
    const content = fs.readFileSync(htmlPath, 'utf-8');
    
    // 测试1: 格式按钮
    test('粗体按钮', content.includes('data-action="bold"'));
    test('斜体按钮', content.includes('data-action="italic"'));
    test('删除线按钮', content.includes('data-action="strikethrough"'));
    
    // 测试2: 标题按钮
    test('H1 按钮', content.includes('data-action="h1"'));
    test('H2 按钮', content.includes('data-action="h2"'));
    test('H3 按钮', content.includes('data-action="h3"'));
    test('H4 按钮', content.includes('data-action="h4"'));
    test('H5 按钮', content.includes('data-action="h5"'));
    test('H6 按钮', content.includes('data-action="h6"'));
    
    // 测试3: 其他按钮
    test('链接按钮', content.includes('data-action="link"'));
    test('图片按钮', content.includes('data-action="image"'));
    test('代码按钮', content.includes('data-action="code"'));
    test('引用按钮', content.includes('data-action="quote"'));
    test('无序列表按钮', content.includes('data-action="ul"'));
    test('有序列表按钮', content.includes('data-action="ol"'));
    test('任务列表按钮', content.includes('data-action="task"'));
    
    // 测试4: 功能按钮
    test('预览切换按钮', content.includes('data-action="preview"'));
    test('主题切换按钮', content.includes('data-action="theme"'));
}

function testKeyboardShortcuts() {
    log('\n【键盘快捷键测试】', 'blue');
    
    const rendererPath = path.join(PROJECT_ROOT, 'src', 'renderer.js');
    const content = fs.readFileSync(rendererPath, 'utf-8');
    
    // 测试1: 快捷键处理
    test('处理 Ctrl+N 新建', content.includes("e.key === 'n'") && content.includes('createNewTab'));
    test('处理 Ctrl+O 打开', content.includes("e.key === 'o'") && content.includes('openFile'));
    test('处理 Ctrl+S 保存', content.includes("e.key === 's'") && content.includes('saveCurrentFile'));
    test('处理 Ctrl+Shift+S 另存为', content.includes('e.shiftKey && e.key === \'s\''));
    test('处理 Ctrl+E 导出 HTML', content.includes("e.key === 'e'") && content.includes('exportHtml'));
    test('处理 Ctrl+Shift+E 导出 PDF', content.includes('e.shiftKey && e.key === \'e\''));
}

function testTabManagement() {
    log('\n【标签页管理测试】', 'blue');
    
    const rendererPath = path.join(PROJECT_ROOT, 'src', 'renderer.js');
    const content = fs.readFileSync(rendererPath, 'utf-8');
    
    // 测试1: 标签页函数
    test('createNewTab 函数', content.includes('function createNewTab'));
    test('switchTab 函数', content.includes('function switchTab'));
    test('closeTab 函数 (async)', content.includes('async function closeTab'));
    test('renderTabs 函数', content.includes('function renderTabs'));
    test('updateTabTitle 函数', content.includes('function updateTabTitle'));
    
    // 测试2: 标签页状态
    test('tabs Map 管理', content.includes('new Map()'));
    test('currentTabId 跟踪', content.includes('currentTabId'));
    test('isModified 跟踪', content.includes('isModified'));
    
    // 测试3: 标签页切换
    test('切换时保存内容', content.includes('currentTab.content = editor.getValue()'));
    test('切换时加载内容', content.includes('editor.setValue(tab.content)'));
}

function testExportFunctionality() {
    log('\n【导出功能测试】', 'blue');
    
    const rendererPath = path.join(PROJECT_ROOT, 'src', 'renderer.js');
    const content = fs.readFileSync(rendererPath, 'utf-8');
    
    // 测试1: HTML 导出
    test('生成导出 HTML 函数', content.includes('function generateExportHtml'));
    test('导出 HTML 菜单处理', content.includes("onMenuExportHtml"));
    test('调用 exportHtml API', content.includes("electronAPI.exportHtml"));
    
    // 测试2: PDF 导出
    test('导出 PDF 菜单处理', content.includes("onMenuExportPdf"));
    test('使用 window.print()', content.includes('printWindow.print()'));
    
    // 测试3: 导出内容
    test('包含基本 HTML 模板', content.includes('<!DOCTYPE html>'));
    test('包含 CSS 样式', content.includes('markdown-body'));
}

function testThemeSupport() {
    log('\n【主题支持测试】', 'blue');
    
    const cssPath = path.join(PROJECT_ROOT, 'src', 'styles.css');
    const cssContent = fs.readFileSync(cssPath, 'utf-8');
    
    const rendererPath = path.join(PROJECT_ROOT, 'src', 'renderer.js');
    const jsContent = fs.readFileSync(rendererPath, 'utf-8');
    
    // 测试1: CSS 变量
    test('定义亮色主题变量', cssContent.includes('--bg-primary: #ffffff'));
    test('定义暗色主题变量', cssContent.includes('[data-theme="dark"]'));
    test('暗色主题背景色', cssContent.includes('--bg-primary: #1e1e1e'));
    
    // 测试2: 主题切换
    test('主题切换按钮', jsContent.includes('toggleTheme'));
    test('切换主题函数', jsContent.includes('function updateEditorTheme'));
    test('更新 CodeMirror 主题', jsContent.includes("editor.setOption('theme'"));
    test('保存主题到 localStorage', jsContent.includes('localStorage.setItem'));
    test('从 localStorage 加载主题', jsContent.includes('localStorage.getItem'));
    
    // 测试3: CodeMirror 主题
    test('使用 material-darker 暗色主题', jsContent.includes('material-darker'));
    test('使用 mdn-like 亮色主题', jsContent.includes('mdn-like'));
}

function testDragAndResize() {
    log('\n【拖拽和调整大小测试】', 'blue');
    
    const rendererPath = path.join(PROJECT_ROOT, 'src', 'renderer.js');
    const content = fs.readFileSync(rendererPath, 'utf-8');
    
    const cssPath = path.join(PROJECT_ROOT, 'src', 'styles.css');
    const cssContent = fs.readFileSync(cssPath, 'utf-8');
    
    // 测试1: 分隔栏拖拽
    test('分隔栏拖拽变量', content.includes('const resizer = document.getElementById'));
    test('拖拽状态变量', content.includes('let isResizing'));
    test('mousedown 事件', content.includes("resizer.addEventListener('mousedown'"));
    test('mousemove 事件', content.includes("document.addEventListener('mousemove'"));
    test('mouseup 事件', content.includes("document.addEventListener('mouseup'"));
    
    // 测试2: CSS 样式
    test('分隔栏 CSS 样式', cssContent.includes('cursor: col-resize'));
}

function testStatusBar() {
    log('\n【状态栏测试】', 'blue');
    
    const htmlPath = path.join(PROJECT_ROOT, 'src', 'index.html');
    const htmlContent = fs.readFileSync(htmlPath, 'utf-8');
    
    const rendererPath = path.join(PROJECT_ROOT, 'src', 'renderer.js');
    const jsContent = fs.readFileSync(rendererPath, 'utf-8');
    
    // 测试1: 状态栏 HTML
    test('状态栏 ID', htmlContent.includes('id="statusBar"'));
    test('文件状态', htmlContent.includes('id="statusFile"'));
    test('行号状态', htmlContent.includes('id="statusLine"'));
    test('字符数状态', htmlContent.includes('id="statusChars"'));
    test('编码状态', htmlContent.includes('id="statusEncoding"'));
    
    // 测试2: 状态更新
    test('更新状态函数', jsContent.includes('function updateStatus'));
    test('更新行号列号', jsContent.includes('行: ${line}, 列: ${col}'));
    test('更新字符数', jsContent.includes('字符: ${charCount}'));
    test('监听光标移动', jsContent.includes("editor.on('cursorActivity'"));
}

function testPreviewSync() {
    log('\n【预览同步测试】', 'blue');
    
    const rendererPath = path.join(PROJECT_ROOT, 'src', 'renderer.js');
    const content = fs.readFileSync(rendererPath, 'utf-8');
    
    // 测试1: 预览更新
    test('更新预览函数', content.includes('function updatePreview'));
    test('预览同步到编辑器', content.includes('syncEditorToPreview'));
    test('编辑器同步到预览', content.includes('syncPreviewToEditor'));
    
    // 测试2: 滚动同步
    test('监听编辑器滚动', content.includes("editor.on('scroll'"));
    test('监听预览滚动', content.includes("preview.addEventListener('scroll'"));
    test('防止循环滚动', content.includes('isEditorScrolling') && content.includes('isPreviewScrolling'));
}

// ==================== 主函数 ====================

function main() {
    log('='.repeat(60), 'blue');
    log('MarkXbook 功能测试', 'blue');
    log('='.repeat(60), 'blue');
    
    testMarkdownParser();
    testEditorConfiguration();
    testMenuDefinition();
    testToolbarButtons();
    testKeyboardShortcuts();
    testTabManagement();
    testExportFunctionality();
    testThemeSupport();
    testDragAndResize();
    testStatusBar();
    testPreviewSync();
    
    log('\n' + '='.repeat(60), 'blue');
    log(`测试结果: ${testsPassed} 通过, ${testsFailed} 失败`, testsFailed === 0 ? 'green' : 'red');
    log('='.repeat(60), 'blue');
    
    process.exit(testsFailed > 0 ? 1 : 0);
}

main();
