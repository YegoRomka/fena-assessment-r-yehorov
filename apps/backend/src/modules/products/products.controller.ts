import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiNotFoundResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';

import { Product } from '#common/entities/product.entity.js';
import { ErrorResponseDto } from '#common/errors/error-response.dto.js';

import { ListProductsQuery, ProductPage } from './products.dto.js';
import { ProductsService } from './products.service.js';

@ApiTags('products')
@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  @ApiOkResponse({ type: ProductPage })
  list(@Query() query: ListProductsQuery): Promise<ProductPage> {
    return this.productsService.list(query.page, query.limit);
  }

  @Get(':id')
  @ApiOkResponse({ type: Product })
  @ApiNotFoundResponse({ type: ErrorResponseDto })
  get(@Param('id') id: string): Promise<Product> {
    return this.productsService.get(id);
  }
}
