import dataSource from './cli-data-source.js';
import { seedCatalogueProducts, seedReferenceData } from './seed.js';

await dataSource.initialize();

try {
  await seedReferenceData(dataSource);
  await seedCatalogueProducts(dataSource);
  console.log('Seed data loaded');
} finally {
  await dataSource.destroy();
}
