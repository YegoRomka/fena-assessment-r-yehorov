import type { components, operations } from './schema.ts';

export type Country = components['schemas']['ProductPage']['country'];
export type Currency = components['schemas']['ProductPrice']['currency'];
export type ProductView = components['schemas']['ProductView'];
export type ProductPage = components['schemas']['ProductPage'];

export type ProductListQuery = NonNullable<operations['ProductsController_getProductListPage']['parameters']['query']>;
export type CategoryListQuery = NonNullable<operations['ProductsController_getCategoryList']['parameters']['query']>;
