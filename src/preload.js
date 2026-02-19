const { contextBridge, ipcRenderer } = require('electron');

// 暴露安全的 API 到渲染进程
contextBridge.exposeInMainWorld('electronAPI', {
    // 文件操作
    openFile: () => ipcRenderer.invoke('dialog:openFile'),
    saveFile: (content) => ipcRenderer.invoke('dialog:saveFile', content),
    saveFileAs: (content) => ipcRenderer.invoke('dialog:saveFileAs', content),
    
    // 读取文件
    readFile: (filePath) => ipcRenderer.invoke('file:read', filePath),
    
    // 导出功能
    exportHtml: (htmlContent, fileName) => ipcRenderer.invoke('export:html', htmlContent, fileName),
    exportPdf: (pdfContent, fileName) => ipcRenderer.invoke('export:pdf', pdfContent, fileName),
    
    // 确认对话框
    showConfirmDialog: (title, message) => ipcRenderer.invoke('dialog:showConfirm', title, message),
    
    // 菜单事件监听
    onMenuNew: (callback) => ipcRenderer.on('menu-new', callback),
    onMenuOpen: (callback) => ipcRenderer.on('menu-open', callback),
    onMenuSave: (callback) => ipcRenderer.on('menu-save', callback),
    onMenuSaveAs: (callback) => ipcRenderer.on('menu-save-as', callback),
    onMenuExportHtml: (callback) => ipcRenderer.on('menu-export-html', callback),
    onMenuExportPdf: (callback) => ipcRenderer.on('menu-export-pdf', callback),
    
    // 移除监听器
    removeAllListeners: (channel) => ipcRenderer.removeAllListeners(channel)
});
