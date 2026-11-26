const vscode = require('vscode');

function countProblems() {
  let errors = 0, warnings = 0;
  for (const [, diags] of vscode.languages.getDiagnostics()) {
    for (const d of diags) {
      if (d.severity === vscode.DiagnosticSeverity.Error) errors++;
      else if (d.severity === vscode.DiagnosticSeverity.Warning) warnings++;
    }
  }
  return { errors, warnings };
}

function pickGif(errors) {
  if (errors === 0) return 'happy.webp';
  if (errors <= 5) return 'sad.webp';
  if (errors <= 15) return 'ugh.webp';
  if (errors <= 20) return 'bad.webp';
  return 'fire.webp';
}

class ErrorGifProvider {
  constructor(context) {
    this.context = context;
    this.view = undefined;
  }

  resolveWebviewView(view) {
    this.view = view;
    view.webview.options = {
      enableScripts: false,
      localResourceRoots: [vscode.Uri.joinPath(this.context.extensionUri, 'media')],
    };
    this.update();
  }

  update() {
    if (!this.view) return;
    const { errors, warnings } = countProblems();
    const gifUri = this.view.webview.asWebviewUri(
      vscode.Uri.joinPath(this.context.extensionUri, 'media', pickGif(errors))
    );
    this.view.webview.html = `<!DOCTYPE html>
<html>
  <body style="text-align:center; font-family: var(--vscode-font-family);">
    <img src="${gifUri}" style="max-width:100%; border-radius:8px;" />
  </body>
</html>`;
  }
}

function activate(context) {
  const provider = new ErrorGifProvider(context);

  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider('errorGif.view', provider)
  );

  // Se actualiza cada vez que cambian los diagnósticos (con debounce)
  let timer;
  context.subscriptions.push(
    vscode.languages.onDidChangeDiagnostics(() => {
      clearTimeout(timer);
      timer = setTimeout(() => provider.update(), 300);
    })
  );
}

function deactivate() {}
module.exports = { activate, deactivate };