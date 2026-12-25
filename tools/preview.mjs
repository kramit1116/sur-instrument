// The built page, served for a tool to open. If it cannot be, what the server said is what is told.
import { spawn } from 'node:child_process';

export async function preview(port) {
  const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--port', String(port), '--strictPort'], { stdio: 'pipe' });
  let said = '';
  server.stderr.on('data', (d) => (said += d));
  await new Promise((ok, no) => {
    server.stdout.on('data', (d) => { said += d; if (d.toString().includes(String(port))) ok(); });
    server.on('exit', (code) => no(new Error(`no preview server (exit ${code}):\n${said.trim() || 'it said nothing'}`)));
  });
  return server;
}
