const { app, BrowserWindow, Menu, dialog, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');

// 创建一个全局变量来保存窗口引用
let mainWindow = null;
let currentFilePath = null;

// 处理打开文件对话框
ipcMain.handle('dialog:openFile', async () => {
    const result = await dialog.showOpenDialog(mainWindow, {
        properties: ['openFile'],
        filters: [
            { name: 'Markdown', extensions: ['md', 'markdown'] },
            { name: '所有文件', extensions: ['*'] }
        ]
    });

    if (!result.canceled && result.filePaths.length > 0) {
        const filePath = result.filePaths[0];
        const content = fs.readFileSync(filePath, 'utf-8');
        currentFilePath = filePath;
        return { filePath, content };
    }
    return null;
});

// 处理保存文件
ipcMain.handle('dialog:saveFile', async (event, content) => {
    if (currentFilePath) {
        fs.writeFileSync(currentFilePath, content, 'utf-8');
        return { success: true, filePath: currentFilePath };
    } else {
        // 如果没有当前文件路径，调用另存为对话框
        const result = await dialog.showSaveDialog(mainWindow, {
            defaultPath: '未命名.md',
            filters: [
                { name: 'Markdown', extensions: ['md'] },
                { name: '所有文件', extensions: ['*'] }
            ]
        });
        
        if (!result.canceled && result.filePath) {
            fs.writeFileSync(result.filePath, content, 'utf-8');
            currentFilePath = result.filePath;
            return { success: true, filePath: result.filePath };
        }
        return { success: false };
    }
});

// 处理另存为
ipcMain.handle('dialog:saveFileAs', async (event, content) => {
    const result = await dialog.showSaveDialog(mainWindow, {
        defaultPath: '未命名.md',
        filters: [
            { name: 'Markdown', extensions: ['md'] },
            { name: '所有文件', extensions: ['*'] }
        ]
    });

    if (!result.canceled && result.filePath) {
        fs.writeFileSync(result.filePath, content, 'utf-8');
        currentFilePath = result.filePath;
        return { success: true, filePath: result.filePath };
    }
    return { success: false };
});

// 处理读取文件
ipcMain.handle('file:read', async (event, filePath) => {
    try {
        const content = fs.readFileSync(filePath, 'utf-8');
        return { success: true, content };
    } catch (error) {
        return { success: false, error: error.message };
    }
});

// 处理确认对话框
ipcMain.handle('dialog:showConfirm', async (event, title, message) => {
    const result = await dialog.showMessageBox(mainWindow, {
        type: 'question',
        buttons: ['是', '否', '取消'],
        defaultId: 0,
        cancelId: 2,
        title: title,
        message: message
    });
    return result.response;
});

// 处理窗口关闭前的确认
ipcMain.handle('dialog:checkClose', async () => {
    // 返回的更改
   当前是否有未保存 // 实际检查在渲染进程完成，这里只是触发
    return true;
});

// 处理导出为 HTML
ipcMain.handle('export:html', async (event, htmlContent, defaultFileName) => {
    const result = await dialog.showSaveDialog(mainWindow, {
        defaultPath: defaultFileName.replace(/\.md$/, '.html'),
        filters: [
            { name: 'HTML', extensions: ['html'] }
        ]
    });

    if (!result.canceled && result.filePath) {
        try {
            fs.writeFileSync(result.filePath, htmlContent, 'utf-8');
            return { success: true, filePath: result.filePath };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }
    return { success: false };
});

// 处理导出为 PDF
ipcMain.handle('export:pdf', async (event, pdfContent, defaultFileName) => {
    const result = await dialog.showSaveDialog(mainWindow, {
        defaultPath: defaultFileName.replace(/\.md$/, '.pdf'),
        filters: [
            { name: 'PDF', extensions: ['pdf'] }
        ]
    });

    if (!result.canceled && result.filePath) {
        try {
            // pdfContent 应该是 Buffer
            if (Buffer.isBuffer(pdfContent)) {
                fs.writeFileSync(result.filePath, pdfContent);
            } else {
                // 如果是 base64 字符串
                const buffer = Buffer.from(pdfContent, 'base64');
                fs.writeFileSync(result.filePath, buffer);
            }
            return { success: true, filePath: result.filePath };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }
    return { success: false };
});

// 创建应用菜单
function createMenu() {
    const template = [
        {
            label: '文件',
            submenu: [
                {
                    label: '新建',
                    accelerator: 'CmdOrCtrl+N',
                    click: () => {
                        mainWindow.webContents.send('menu-new');
                    }
                },
                {
                    label: '打开',
                    accelerator: 'CmdOrCtrl+O',
                    click: () => {
                        mainWindow.webContents.send('menu-open');
                    }
                },
                {
                    label: '保存',
                    accelerator: 'CmdOrCtrl+S',
                    click: () => {
                        mainWindow.webContents.send('menu-save');
                    }
                },
                {
                    label: '另存为',
                    accelerator: 'CmdOrCtrl+Shift+S',
                    click: () => {
                        mainWindow.webContents.send('menu-save-as');
                    }
                },
                { type: 'separator' },
                {
                    label: '导出',
                    submenu: [
                        {
                            label: '导出为 HTML',
                            accelerator: 'CmdOrCtrl+E',
                            click: () => {
                                mainWindow.webContents.send('menu-export-html');
                            }
                        },
                        {
                            label: '导出为 PDF',
                            accelerator: 'CmdOrCtrl+Shift+E',
                            click: () => {
                                mainWindow.webContents.send('menu-export-pdf');
                            }
                        }
                    ]
                },
                { type: 'separator' },
                {
                    label: '退出',
                    accelerator: 'CmdOrCtrl+Q',
                    click: () => {
                        app.quit();
                    }
                }
            ]
        },
        {
            label: '编辑',
            submenu: [
                { label: '撤销', accelerator: 'CmdOrCtrl+Z', role: 'undo' },
                { label: '重做', accelerator: 'CmdOrCtrl+Shift+Z', role: 'redo' },
                { type: 'separator' },
                { label: '剪切', accelerator: 'CmdOrCtrl+X', role: 'cut' },
                { label: '复制', accelerator: 'CmdOrCtrl+C', role: 'copy' },
                { label: '粘贴', accelerator: 'CmdOrCtrl+V', role: 'paste' },
                { label: '全选', accelerator: 'CmdOrCtrl+A', role: 'selectAll' }
            ]
        },
        {
            label: '视图',
            submenu: [
                { label: '重新加载', accelerator: 'CmdOrCtrl+R', role: 'reload' },
                { label: '切换开发者工具', accelerator: 'F12', role: 'toggleDevTools' },
                { type: 'separator' },
                { label: '放大', accelerator: 'CmdOrCtrl+Plus', role: 'zoomIn' },
                { label: '缩小', accelerator: 'CmdOrCtrl+-', role: 'zoomOut' },
                { label: '重置缩放', accelerator: 'CmdOrCtrl+0', role: 'resetZoom' },
                { type: 'separator' },
                { label: '全屏', accelerator: 'F11', role: 'togglefullscreen' }
            ]
        },
        {
            label: '帮助',
            submenu: [
                {
                    label: '关于',
                    click: () => {
                        const { dialog } = require('electron');
                        dialog.showMessageBox(mainWindow, {
                            type: 'info',
                            title: '关于 MarkXbook',
                            message: 'MarkXbook v1.0.0',
                            detail: '基于 TDD 模式的 Electron Markdown 编辑器'
                        });
                    }
                }
            ]
        }
    ];

    const menu = Menu.buildFromTemplate(template);
    Menu.setApplicationMenu(menu);
}

// 创建主窗口
function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1200,
        height: 800,
        minWidth: 800,
        minHeight: 600,
        title: 'MarkXbook - Markdown 编辑器',
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false
        }
    });

    // 加载 HTML 文件
    mainWindow.loadFile(path.join(__dirname, 'index.html'));

    // 窗口关闭时触发
    mainWindow.on('closed', () => {
        mainWindow = null;
    });

    // 窗口关闭前检查未保存的更改
    mainWindow.on('close', (e) => {
        // 这里可以让渲染进程检查是否有未保存的更改
        // 由于是多标签设计，关闭窗口时应该检查所有标签
        // 可以发送消息让渲染进程处理
        // 这里简单处理，如果用户选择不保存，直接关闭
    });

    // 创建菜单
    createMenu();

    console.log('MarkXbook 主窗口已创建');
}

// 应用就绪时创建窗口
app.whenReady().then(() => {
    createWindow();

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        }
    });
});

// 所有窗口关闭时退出应用
app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});
