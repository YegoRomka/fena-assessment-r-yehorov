import dataSource from './cli-data-source.js';
import { seedReferenceData } from './seed.js';

await dataSource.initialize();

try {
  await seedReferenceData(dataSource);
  console.log('Seed data loaded');
} finally {
  await dataSource.destroy();
}
