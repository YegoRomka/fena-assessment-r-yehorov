export const WORKER_JOBS = ['messages', 'order-expiry', 'payment-reconciliation', 'refund-reconciliation'] as const;

export type WorkerJob = (typeof WORKER_JOBS)[number];

function isWorkerJob(value: string): value is WorkerJob {
  return WORKER_JOBS.includes(value as WorkerJob);
}

export function getWorkerJobs(): WorkerJob[] {
  const value = process.env.WORKER_JOBS?.trim();

  if (!value) {
    return [...WORKER_JOBS];
  }

  const jobs = [...new Set(value.split(',').map((job) => job.trim()))];
  const unknownJobs = jobs.filter((job) => !isWorkerJob(job));

  if (unknownJobs.length > 0) {
    throw new Error(`WORKER_JOBS contains unknown jobs: ${unknownJobs.join(', ')}; known: ${WORKER_JOBS.join(', ')}`);
  }

  return jobs as WorkerJob[];
}
