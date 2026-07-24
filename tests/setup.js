// Mock 全局库
const mockMarked = {
  setOptions: vi.fn(),
  use: vi.fn(),
  parse: vi.fn((text) => `<p>${text}</p>`),
  Renderer: vi.fn().mockImplementation(() => ({
    code: vi.fn()
  }))
};

const mockHljs = {
  getLanguage: vi.fn(),
  highlight: vi.fn((code) => ({ value: code })),
  highlightAuto: vi.fn((code) => ({ value: code }))
};

const mockCodeMirror = vi.fn(() => ({
  getValue: vi.fn(),
  setValue: vi.fn(),
  getCursor: vi.fn(),
  setCursor: vi.fn(),
  getSelection: vi.fn(),
  replaceSelection: vi.fn(),
  replaceRange: vi.fn(),
  getLine: vi.fn(),
  getScrollInfo: vi.fn(),
  scrollTo: vi.fn(),
  on: vi.fn(),
  setOption: vi.fn(),
  focus: vi.fn()
}));

// 设置全局变量
global.CodeMirror = mockCodeMirror;
global.marked = mockMarked;
global.hljs = mockHljs;

// Mock DOM 元素
const mockElements = {
  editor: document.createElement('div'),
  preview: document.createElement('div'),
  previewPane: document.createElement('div'),
  editorPane: document.createElement('div'),
  editorContainer: document.createElement('div'),
  tabBar: document.createElement('div'),
  tabAdd: document.createElement('button'),
  toolbar: document.createElement('div'),
  togglePreview: document.createElement('button'),
  toggleTheme: document.createElement('button'),
  statusFile: document.createElement('span'),
  statusLine: document.createElement('span'),
  statusChars: document.createElement('span'),
  resizer: document.createElement('div')
};

Object.entries(mockElements).forEach(([key, el]) => {
  el.id = key;
  document.body.appendChild(el);
});

// Mock window.electronAPI
global.window = {
  electronAPI: {
    openFile: vi.fn(),
    saveFile: vi.fn(),
    saveFileAs: vi.fn(),
    exportHtml: vi.fn(),
    onMenuNew: vi.fn(),
    onMenuOpen: vi.fn(),
    onMenuSave: vi.fn(),
    onMenuSaveAs: vi.fn(),
    onMenuExportHtml: vi.fn(),
    onMenuExportPdf: vi.fn()
  }
};
