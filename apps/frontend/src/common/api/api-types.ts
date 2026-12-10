import type { components, operations } from './schema.ts';

export type Country = components['schemas']['ProductList']['country'];
export type Currency = components['schemas']['ProductPrice']['currency'];
export type ProductView = components['schemas']['ProductView'];
export type ProductList = components['schemas']['ProductList'];

export type ProductListQuery = NonNullable<operations['ProductsController_getProductList']['parameters']['query']>;
export type ProductQuery = NonNullable<operations['ProductsController_getProduct']['parameters']['query']>;
export type CategoryListQuery = NonNullable<operations['ProductsController_getCategoryList']['parameters']['query']>;
export type Customer = components['schemas']['Customer'];
