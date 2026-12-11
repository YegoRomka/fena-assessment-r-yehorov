import { spawnSync } from 'node:child_process';
import { styleText } from 'node:util';

interface Step {
  name: string;
  script: string;
}

const STEPS: Step[] = [
  { name: 'Start PostgreSQL', script: 'db:up' },
  { name: 'Apply migrations', script: 'db:migrate' },
  { name: 'Load seed data', script: 'db:seed' },
];

for (const step of STEPS) {
  console.log(styleText('cyan', `\n> ${step.name} (pnpm ${step.script})`));

  const result = spawnSync(`pnpm ${step.script}`, { stdio: 'inherit', shell: true });

  if (result.status !== 0) {
    const reason = result.error?.message ?? `exit code ${result.status ?? result.signal}`;

    console.error(styleText('red', `\nDatabase setup failed at "${step.name}": ${reason}`));
    process.exit(1);
  }
}

console.log(styleText('green', '\nDatabase is ready'));
