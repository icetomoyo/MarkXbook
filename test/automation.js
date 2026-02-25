/**
 * MarkXbook 自动化测试脚本
 * 运行方式: node test/automation.js
 */

const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

// 测试配置
const TEST_TIMEOUT = 5000; // 5秒超时
const PROJECT_ROOT = path.join(__dirname, '..');  // 项目根目录

// 测试结果
const testResults = {
    passed: 0,
    failed: 0,
    tests: []
};

// 日志颜色
const colors = {
    reset: '\x1b[0m',
    green: '\x1b[32m',
    red: '\x1b[31m',
    yellow: '\x1b[33m',
    blue: '\x1b[34m'
};

function log(message, color = 'reset') {
    console.log(`${colors[color]}${message}${colors.reset}`);
}

function logTest(name, passed, error = null) {
    const status = passed ? '✓' : '✗';
    const color = passed ? 'green' : 'red';
    log(`${status} ${name}`, color);
    
    testResults.tests.push({ name, passed, error });
    if (passed) {
        testResults.passed++;
    } else {
        testResults.failed++;
        if (error) {
            log(`  错误: ${error}`, 'red');
        }
    }
}

// 测试1: 检查文件存在性
function testFilesExist() {
    log('\n测试1: 检查必要文件存在', 'blue');
    
    const requiredFiles = [
        'src/main.js',
        'src/preload.js',
        'src/renderer.js',
        'src/index.html',
        'src/styles.css',
        'src/marked.js',
        'package.json'
    ];
    
    let allExist = true;
    for (const file of requiredFiles) {
        const filePath = path.join(PROJECT_ROOT, file);
        if (!fs.existsSync(filePath)) {
            log(`  缺少文件: ${file}`, 'red');
            allExist = false;
        }
    }
    
    logTest('必要文件存在', allExist, allExist ? null : '缺少必要文件');
}

// 测试2: 检查 package.json
function testPackageJson() {
    log('\n测试2: 检查 package.json', 'blue');
    
    try {
        const packagePath = path.join(PROJECT_ROOT, 'package.json');
        const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf-8'));
        
        // 检查必要字段
        const hasName = packageJson.name === 'markxbook';
        const hasMain = packageJson.main === 'src/main.js';
        const hasStart = packageJson.scripts && packageJson.scripts.start;
        
        logTest('package.json 格式正确', hasName && hasMain && hasStart);
        
        // 检查依赖
        const hasElectron = packageJson.devDependencies && packageJson.devDependencies.electron;
        const hasCodeMirror = packageJson.dependencies && packageJson.dependencies.codemirror;
        const hasMarked = packageJson.dependencies && packageJson.dependencies.marked;
        const hasHighlight = packageJson.dependencies && packageJson.dependencies['highlight.js'];
        
        logTest('依赖项完整', hasElectron && hasCodeMirror && hasMarked && hasHighlight);
        
    } catch (e) {
        logTest('package.json 可读', false, e.message);
    }
}

// 测试3: 检查 JavaScript 语法
function testJavaScriptSyntax() {
    log('\n测试3: 检查 JavaScript 语法', 'blue');
    
    const jsFiles = [
        'src/main.js',
        'src/preload.js',
        'src/renderer.js'
    ];
    
    let allValid = true;
    for (const file of jsFiles) {
        const filePath = path.join(PROJECT_ROOT, file);
        try {
            require('child_process').execSync(`node -c "${filePath}"`, { stdio: 'pipe' });
        } catch (e) {
            log(`  ${file} 语法错误`, 'red');
            allValid = false;
        }
    }
    
    logTest('JavaScript 语法正确', allValid);
}

// 测试4: 检查 HTML 结构
function testHtmlStructure() {
    log('\n测试4: 检查 HTML 结构', 'blue');
    
    try {
        const htmlPath = path.join(PROJECT_ROOT, 'src', 'index.html');
        const html = fs.readFileSync(htmlPath, 'utf-8');
        
        // 检查必要的元素
        const hasEditor = html.includes('id="editor"');
        const hasPreview = html.includes('id="preview"');
        const hasTabBar = html.includes('id="tabBar"');
        const hasToolbar = html.includes('id="toolbar"');
        const hasStatusBar = html.includes('id="statusBar"');
        
        logTest('HTML 包含编辑器元素', hasEditor && hasPreview);
        logTest('HTML 包含 UI 组件', hasTabBar && hasToolbar && hasStatusBar);
        
        // 检查必要的脚本引用
        const hasCodeMirror = html.includes('codemirror');
        const hasMarked = html.includes('marked.js');
        
        logTest('HTML 引用必要脚本', hasCodeMirror && hasMarked);
        
    } catch (e) {
        logTest('HTML 可读', false, e.message);
    }
}

// 测试5: 检查 CSS 结构
function testCssStructure() {
    log('\n测试5: 检查 CSS 结构', 'blue');
    
    try {
        const cssPath = path.join(PROJECT_ROOT, 'src', 'styles.css');
        const css = fs.readFileSync(cssPath, 'utf-8');
        
        // 检查必要的样式定义
        const hasEditorStyles = css.includes('#editor');
        const hasPreviewStyles = css.includes('#preview');
        const hasTabStyles = css.includes('.tab-');
        const hasThemeStyles = css.includes('[data-theme=');
        
        logTest('CSS 包含编辑器样式', hasEditorStyles);
        logTest('CSS 包含预览样式', hasPreviewStyles);
        logTest('CSS 包含标签样式', hasTabStyles);
        logTest('CSS 包含主题样式', hasThemeStyles);
        
    } catch (e) {
        logTest('CSS 可读', false, e.message);
    }
}

// 测试6: 检查 node_modules
function testNodeModules() {
    log('\n测试6: 检查 node_modules', 'blue');
    
    const requiredModules = [
        'node_modules/electron',
        'node_modules/codemirror',
        'node_modules/marked',
        'node_modules/highlight.js'
    ];
    
    let allExist = true;
    for (const module of requiredModules) {
        const modulePath = path.join(PROJECT_ROOT, module);
        if (!fs.existsSync(modulePath)) {
            log(`  缺少模块: ${module}`, 'red');
            allExist = false;
        }
    }
    
    logTest('node_modules 完整', allExist);
}

// 测试7: 模拟应用启动 (不实际启动窗口)
function testAppStartup() {
    log('\n测试7: 应用启动模拟', 'blue');
    
    // 检查 main.js 是否可以加载
    try {
        // 模拟 require
        const mainPath = path.join(PROJECT_ROOT, 'src', 'main.js');
        const mainContent = fs.readFileSync(mainPath, 'utf-8');
        
        // 检查必要的模块引入
        const hasElectron = mainContent.includes("require('electron')");
        const hasApp = mainContent.includes('app.whenReady');
        const hasBrowserWindow = mainContent.includes('BrowserWindow');
        const hasMenu = mainContent.includes('Menu');
        
        logTest('main.js 包含 Electron 初始化', hasElectron && hasApp);
        logTest('main.js 包含窗口创建', hasBrowserWindow);
        logTest('main.js 包含菜单创建', hasMenu);
        
    } catch (e) {
        logTest('main.js 可读', false, e.message);
    }
}

// 测试8: 检查渲染进程代码
function testRendererCode() {
    log('\n测试8: 检查渲染进程代码', 'blue');
    
    try {
        const rendererPath = path.join(PROJECT_ROOT, 'src', 'renderer.js');
        const renderer = fs.readFileSync(rendererPath, 'utf-8');
        
        // 检查必要的函数
        const hasInitEditor = renderer.includes('function initEditor');
        const hasCreateNewTab = renderer.includes('function createNewTab');
        const hasSwitchTab = renderer.includes('function switchTab');
        const hasCloseTab = renderer.includes('function closeTab');
        const hasSaveCurrentFile = renderer.includes('function saveCurrentFile');
        const hasOpenFile = renderer.includes('function openFile');
        const hasUpdatePreview = renderer.includes('function updatePreview');
        const hasParseMarkdown = renderer.includes('function parseMarkdown');
        
        logTest('renderer.js 包含初始化函数', hasInitEditor);
        logTest('renderer.js 包含标签页函数', hasCreateNewTab && hasSwitchTab && hasCloseTab);
        logTest('renderer.js 包含文件操作函数', hasSaveCurrentFile && hasOpenFile);
        logTest('renderer.js 包含预览函数', hasUpdatePreview && hasParseMarkdown);
        
    } catch (e) {
        logTest('renderer.js 可读', false, e.message);
    }
}

// 测试9: 检查 preload.js
function testPreloadCode() {
    log('\n测试9: 检查 preload.js', 'blue');
    
    try {
        const preloadPath = path.join(PROJECT_ROOT, 'src', 'preload.js');
        const preload = fs.readFileSync(preloadPath, 'utf-8');
        
        // 检查必要的 API 暴露
        const hasOpenFile = preload.includes('openFile');
        const hasSaveFile = preload.includes('saveFile');
        const hasSaveFileAs = preload.includes('saveFileAs');
        const hasContextBridge = preload.includes('contextBridge');
        const hasIpcRenderer = preload.includes('ipcRenderer');
        
        logTest('preload.js 包含 contextBridge', hasContextBridge);
        logTest('preload.js 暴露文件操作 API', hasOpenFile && hasSaveFile && hasSaveFileAs);
        logTest('preload.js 包含 IPC', hasIpcRenderer);
        
    } catch (e) {
        logTest('preload.js 可读', false, e.message);
    }
}

// 测试10: 检查主进程 IPC 处理
function testIpcHandlers() {
    log('\n测试10: 检查主进程 IPC 处理', 'blue');
    
    try {
        const mainPath = path.join(PROJECT_ROOT, 'src', 'main.js');
        const main = fs.readFileSync(mainPath, 'utf-8');
        
        // 检查必要的 IPC 处理
        const hasOpenFile = main.includes("ipcMain.handle('dialog:openFile'");
        const hasSaveFile = main.includes("ipcMain.handle('dialog:saveFile'");
        const hasSaveFileAs = main.includes("ipcMain.handle('dialog:saveFileAs'");
        const hasExportHtml = main.includes("ipcMain.handle('export:html'");
        const hasExportPdf = main.includes("ipcMain.handle('export:pdf'");
        
        logTest('主进程处理文件对话框', hasOpenFile && hasSaveFile && hasSaveFileAs);
        logTest('主进程处理导出', hasExportHtml && hasExportPdf);
        
    } catch (e) {
        logTest('main.js IPC 处理', false, e.message);
    }
}

// 打印测试结果摘要
function printSummary() {
    log('\n' + '='.repeat(50), 'blue');
    log('测试结果摘要', 'blue');
    log('='.repeat(50), 'blue');
    
    log(`总计: ${testResults.passed + testResults.failed}`, 'reset');
    log(`通过: ${testResults.passed}`, 'green');
    log(`失败: ${testResults.failed}`, testResults.failed > 0 ? 'red' : 'green');
    
    if (testResults.failed > 0) {
        log('\n失败的测试:', 'red');
        testResults.tests.forEach(t => {
            if (!t.passed) {
                log(`  - ${t.name}`, 'red');
                if (t.error) {
                    log(`    ${t.error}`, 'yellow');
                }
            }
        });
    }
    
    log('\n' + '='.repeat(50), 'blue');
}

// 主函数
async function main() {
    log('='.repeat(50), 'blue');
    log('MarkXbook 自动化测试', 'blue');
    log('='.repeat(50), 'blue');
    
    // 运行所有测试
    testFilesExist();
    testPackageJson();
    testJavaScriptSyntax();
    testHtmlStructure();
    testCssStructure();
    testNodeModules();
    testAppStartup();
    testRendererCode();
    testPreloadCode();
    testIpcHandlers();
    
    // 打印结果
    printSummary();
    
    // 返回退出码
    process.exit(testResults.failed > 0 ? 1 : 0);
}

main();
