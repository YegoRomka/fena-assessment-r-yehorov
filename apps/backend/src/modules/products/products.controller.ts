import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiBadRequestResponse, ApiNotFoundResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';

import type { Customer } from '#common/entities/customer.entity.js';
import { ErrorResponseDto } from '#common/errors/error-response.dto.js';
import { ApiOptionalCustomerHeader, OptionalCurrentCustomer } from '#modules/customers/current-customer.decorator.js';

import { ProductCatalogueQuery, ProductPage, ProductPageQuery, ProductView } from './products.dto.js';
import { ProductsService } from './products.service.js';

@ApiTags('products')
@ApiOptionalCustomerHeader()
@ApiBadRequestResponse({
  type: ErrorResponseDto,
  description: 'VALIDATION_FAILED, also when a guest gives no country or a customer gives country or currency',
})
@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  @ApiOkResponse({
    type: ProductPage,
    description: 'Products that have a price in the currencies shown, ordered by name',
  })
  getProductListPage(
    @OptionalCurrentCustomer() customer: Customer | null,
    @Query() query: ProductPageQuery,
  ): Promise<ProductPage> {
    return this.productsService.getProductListPage(customer, query);
  }

  @Get('categories')
  @ApiOkResponse({ type: [String], description: 'Categories of the products shown, in alphabetical order' })
  getCategoryList(
    @OptionalCurrentCustomer() customer: Customer | null,
    @Query() query: ProductCatalogueQuery,
  ): Promise<string[]> {
    return this.productsService.getCategoryList(customer, query);
  }

  @Get(':productId')
  @ApiOkResponse({ type: ProductView })
  @ApiNotFoundResponse({ type: ErrorResponseDto, description: 'PRODUCT_NOT_FOUND, also when it has no price shown' })
  getProduct(
    @OptionalCurrentCustomer() customer: Customer | null,
    @Query() query: ProductCatalogueQuery,
    @Param('productId') productId: string,
  ): Promise<ProductView> {
    return this.productsService.getProductView(customer, query, productId);
  }
}
