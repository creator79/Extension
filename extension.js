const vscode = require('vscode');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const simpleGit = require('simple-git');
const path = require('path');

const GEMINI_API_KEY = 'AIzaSyDNQXVeQa2GPPHINUhD6DVwSFYXxNnfMKU'; // Store securely
const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);

async function getStagedDiff(workspaceFolder) {
  const git = simpleGit(workspaceFolder);
  return await git.diff(['--cached']);
}

async function generateCommitMessage(diff) {
  const prompt = `Here is a git diff:\n${diff}\nGenerate a meaningful commit message for these changes.`;
  // Using the Gemini API (pseudo usage; adjust to actual SDK)
  const model = genAI.getGenerativeModel({ model: 'gemini-1.5-pro' });
  const result = await model.generateContent(prompt);
  return result.response.text();
}

async function setSCMInputMessage(msg) {
  const repo = (vscode.scm && vscode.scm.repositories && vscode.scm.repositories);
  if (repo && repo.inputBox) {
    repo.inputBox.value = msg;
  } else {
    vscode.window.showErrorMessage('SCM Input Box not found.');
  }
}

async function activate(context) {
  // Command: Generate AI Commit Message in SCM
  context.subscriptions.push(
    vscode.commands.registerCommand('extension.generateCommitMsg', async () => {
      const workspaceFolder = vscode.workspace.workspaceFolders.uri.fsPath;
      const diff = await getStagedDiff(workspaceFolder);
      const msg = await generateCommitMessage(diff);
      await setSCMInputMessage(msg);
      vscode.window.showInformationMessage('AI-generated commit message ready in SCM input.');
    })
  );

  // Command: Generate commit via shell like "/commit"
  vscode.window.onDidWriteTerminalData(async (e) => {
    if (e.data.trim().startsWith('/commit')) {
      const workspaceFolder = (vscode.workspace.workspaceFolders && vscode.workspace.workspaceFolders.uri.fsPath);
      const diff = await getStagedDiff(workspaceFolder);
      const msg = await generateCommitMessage(diff);
      e.terminal.sendText(`git commit -m "${msg.replace(/"/g, '\\"')}"\n`);
      vscode.window.showInformationMessage('AI commit executed in terminal.');
    }
  });
}

exports.activate = activate;
exports.deactivate = function () {};
