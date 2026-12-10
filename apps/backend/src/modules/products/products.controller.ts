import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiNotFoundResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';

import { Product } from '#common/entities/product.entity.js';
import { ErrorResponseDto } from '#common/errors/error-response.dto.js';

import { ProductPage, ProductPageQuery } from './products.dto.js';
import { ProductsService } from './products.service.js';

@ApiTags('products')
@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  @ApiOkResponse({ type: ProductPage })
  getProductListPage(@Query() query: ProductPageQuery): Promise<ProductPage> {
    return this.productsService.getProductListPage(query.page, query.limit);
  }

  @Get(':productId')
  @ApiOkResponse({ type: Product })
  @ApiNotFoundResponse({ type: ErrorResponseDto })
  getProduct(@Param('productId') productId: string): Promise<Product> {
    return this.productsService.getProductById(productId);
  }
}
