import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { styleText } from 'node:util';

type Color = Parameters<typeof styleText>[0];

interface Service {
  name: string;
  cwd: string;
  args: string[];
  color: Color;
}

const ROOT_DIR = join(import.meta.dirname, '..');

const SETUP_DB_SCRIPT = join(import.meta.dirname, 'setup-db.ts');

const BUILD_COMMAND =
  'pnpm --filter @orders/api... --filter @orders/payment-provider --filter @orders/mail-provider build';

const SERVICES: Service[] = [
  { name: 'backend', cwd: 'apps/backend', args: ['dist/src/main.js'], color: 'green' },
  { name: 'worker', cwd: 'apps/backend', args: ['dist/src/worker.js'], color: 'yellow' },
  { name: 'payment-a', cwd: 'apps/payment-provider', args: ['dist/main.js', 'mock_a'], color: 'magenta' },
  { name: 'payment-b', cwd: 'apps/payment-provider', args: ['dist/main.js', 'mock_b'], color: 'magenta' },
  { name: 'mail', cwd: 'apps/mail-provider', args: ['dist/main.js'], color: 'blue' },
  { name: 'frontend', cwd: 'apps/frontend', args: ['node_modules/vite/bin/vite.js'], color: 'cyan' },
];

const NAME_WIDTH = Math.max(...SERVICES.map((service) => service.name.length));

function runStep(name: string, command: string): void {
  console.log(styleText('cyan', `\n> ${name}`));

  const result = spawnSync(command, { stdio: 'inherit', shell: true });

  if (result.status !== 0) {
    console.error(styleText('red', `\n${name} failed`));
    process.exit(1);
  }
}

function isRunning(child: ChildProcess): boolean {
  return child.pid !== undefined && child.exitCode === null && child.signalCode === null;
}

runStep('Set up the database', `"${process.execPath}" "${SETUP_DB_SCRIPT}"`);
runStep('Build the backend and the mock providers', BUILD_COMMAND);

console.log(styleText('cyan', '\n> Start the services (Ctrl+C stops all)\n'));

const children: ChildProcess[] = [];
let stopping = false;
let exitCode = 0;

function stopAll(code: number): void {
  if (stopping) {
    return;
  }

  stopping = true;
  exitCode = code;

  for (const child of children) {
    if (isRunning(child)) {
      child.kill('SIGTERM');
    }
  }
}

function exitWhenAllStopped(): void {
  if (children.every((child) => !isRunning(child))) {
    process.exit(exitCode);
  }
}

function pipeLines(service: Service, stream: NodeJS.ReadableStream, write: (line: string) => void): void {
  const prefix = styleText(service.color, `[${service.name.padEnd(NAME_WIDTH)}]`);

  createInterface({ input: stream }).on('line', (line) => write(`${prefix} ${line}`));
}

for (const service of SERVICES) {
  const child = spawn(process.execPath, service.args, {
    cwd: join(ROOT_DIR, service.cwd),
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  children.push(child);
  pipeLines(service, child.stdout, (line) => console.log(line));
  pipeLines(service, child.stderr, (line) => console.error(line));

  child.on('error', (error) => {
    console.error(styleText('red', `${service.name} failed to start: ${error.message}`));
    stopAll(1);
    exitWhenAllStopped();
  });

  child.on('exit', (code, signal) => {
    if (!stopping) {
      console.error(
        styleText('red', `${service.name} stopped (${signal ?? `exit code ${code}`}), stopping the others`),
      );
      stopAll(1);
    }

    exitWhenAllStopped();
  });
}

process.on('SIGINT', () => stopAll(0));
process.on('SIGTERM', () => stopAll(0));
