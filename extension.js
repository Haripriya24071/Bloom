const vscode = require('vscode')
const {randomBytes} = require('crypto')
const {Garden} = require('./garden')

exports.activate = context => {
  const {window, workspace, tasks, commands, Uri} = vscode
  let panel
  const send = () => {
    if (!panel?.visible) return
    const config = workspace.getConfiguration('bloom')
    panel.webview.postMessage({
      state: garden.state, flower: config.get('flower')
    })
  }
  const garden = new Garden(send)
  const add = item => context.subscriptions.push(item)
  add({dispose: () => garden.dispose()})
  add(window.registerWebviewViewProvider('bloom.garden', {
    resolveWebviewView(view) {
      panel = view
      const web = view.webview
      const root = Uri.joinPath(context.extensionUri, 'media')
      web.options = {enableScripts:true, localResourceRoots:[root]}
      const nonce = randomBytes(16).toString('hex')
      const url = name => web.asWebviewUri(Uri.joinPath(root,name))
      const listeners = [
        web.onDidReceiveMessage(m => { if(m === 'ready') send() }),
        view.onDidChangeVisibility(send)
      ]
      view.onDidDispose(() => {
        listeners.forEach(l => l.dispose())
        if(panel === view) panel = undefined
      })
      web.html = `<!doctype html><html><head>
        <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${web.cspSource}; script-src 'nonce-${nonce}'">
        <link rel="stylesheet" href="${url('garden.css')}"></head>
        <body><main aria-label="Bloom"></main>
        <script nonce="${nonce}" src="${url('three.js')}"></script>
        <script nonce="${nonce}" src="${url('scene.js')}"></script></body></html>`
    }
  }))
  add(workspace.onDidChangeConfiguration(e => { if(e.affectsConfiguration('bloom')) send() }))
  add(workspace.onDidChangeTextDocument(e => {
    if(e.contentChanges.length && ['file','untitled','vscode-remote'].includes(e.document.uri.scheme)) garden.edit()
  }))
  add(tasks.onDidStartTask(e => garden.start(e.execution)))
  add(tasks.onDidEndTaskProcess(e => garden.end(e.execution,e.exitCode === 0,e.exitCode != null)))
  add(tasks.onDidEndTask(e => garden.end(e.execution,false,false)))
  if(window.onDidStartTerminalShellExecution && window.onDidEndTerminalShellExecution){
    add(window.onDidStartTerminalShellExecution(e => garden.start(e.execution)))
    add(window.onDidEndTerminalShellExecution(e => garden.end(e.execution,e.exitCode === 0,e.exitCode != null)))
  }
  const cmd = (name,fn) => add(commands.registerCommand('bloom.'+name,fn))
  const key = id => 'agent:'+(typeof id === 'string' ? id : 'default')
  cmd('start',id => garden.start(key(id), 'agent'))
  cmd('generate',id => garden.generate(key(id)))
  cmd('finish',id => garden.end(key(id),true))
  cmd('cancel',id => garden.end(key(id),false,false))
  cmd('celebrate',() => garden.bloom())
  cmd('settings',() => commands.executeCommand('workbench.action.openSettings','@ext:Haripriya24071.bloom'))
}
