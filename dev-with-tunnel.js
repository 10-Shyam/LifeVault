const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const tunnelFilePath = path.join(__dirname, 'src', 'lib', 'tunnel.json');

// Ensure directories exist
const dir = path.dirname(tunnelFilePath);
if (!fs.existsSync(dir)) {
  fs.mkdirSync(dir, { recursive: true });
}

// Clear existing tunnel URL on start
try {
  fs.writeFileSync(tunnelFilePath, JSON.stringify({ url: '' }, null, 2));
} catch (e) {
  console.error('Failed to clear tunnel.json:', e);
}

console.log('🔄 Starting Next.js Dev Server...');
const nextDev = spawn('npx', ['next', 'dev', '-H', '0.0.0.0', '-p', '3000'], {
  shell: true,
  stdio: 'inherit'
});

console.log('🔄 Starting Cloudflare Quick Tunnel...');
const cloudflaredPath = path.join(__dirname, 'cloudflared.exe');
const cloudflared = spawn(cloudflaredPath, ['tunnel', '--url', 'http://localhost:3000'], {
  shell: true
});

let urlDetected = false;

function detectUrl(text) {
  if (urlDetected) return;
  const match = text.match(/https:\/\/[a-zA-Z0-9\-]+\.trycloudflare\.com/);
  if (match) {
    const url = match[0];
    urlDetected = true;
    console.log('\n==================================================');
    console.log(`🚀 Public Tunnel Established: ${url}`);
    console.log('==================================================\n');
    try {
      fs.writeFileSync(tunnelFilePath, JSON.stringify({ url }, null, 2));
    } catch (e) {
      console.error('Failed to write tunnel.json:', e);
    }
  }
}

cloudflared.stdout.on('data', (data) => {
  const output = data.toString();
  process.stdout.write(`[cloudflared] ${output}`);
  detectUrl(output);
});

cloudflared.stderr.on('data', (data) => {
  const output = data.toString();
  process.stderr.write(`[cloudflared] ${output}`);
  detectUrl(output);
});

nextDev.on('close', (code) => {
  console.log(`Next.js process exited with code ${code}`);
  cloudflared.kill();
  process.exit(code);
});

cloudflared.on('close', (code) => {
  console.log(`Cloudflared process exited with code ${code}`);
  nextDev.kill();
  process.exit(code);
});

process.on('SIGINT', () => {
  console.log('Stopping all processes...');
  nextDev.kill();
  cloudflared.kill();
  process.exit();
});
process.on('SIGTERM', () => {
  console.log('Stopping all processes...');
  nextDev.kill();
  cloudflared.kill();
  process.exit();
});
