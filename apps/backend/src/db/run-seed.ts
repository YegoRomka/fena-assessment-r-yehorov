import { Customer } from '#common/entities/customer.entity.js';

import dataSource from './cli-data-source.js';
import { seedCatalogueProducts, seedReferenceData } from './seed.js';

await dataSource.initialize();

try {
  if (await dataSource.getRepository(Customer).exists()) {
    console.log('Seed data already loaded, skipped');
  } else {
    await seedReferenceData(dataSource);
    await seedCatalogueProducts(dataSource);
    console.log('Seed data loaded');
  }
} finally {
  await dataSource.destroy();
}
