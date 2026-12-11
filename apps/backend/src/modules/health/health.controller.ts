import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ApiOkResponse, ApiServiceUnavailableResponse, ApiTags } from '@nestjs/swagger';
import { HealthCheck, HealthCheckService, TypeOrmHealthIndicator, type HealthCheckResult } from '@nestjs/terminus';

import { ErrorResponseDto } from '#common/errors/error-response.dto.js';

import { LivenessStatus } from './health.dto.js';
import { ServiceNotReadyError } from './health.errors.js';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(
    private readonly healthCheckService: HealthCheckService,
    private readonly typeOrmHealthIndicator: TypeOrmHealthIndicator,
  ) {}

  @Get('live')
  @ApiOkResponse({
    type: LivenessStatus,
    description: 'Liveness: the process serves HTTP. Does not check dependencies; a restart does not fix them',
  })
  getLiveness(): LivenessStatus {
    return { status: 'ok' };
  }

  @Get('ready')
  @HealthCheck({ swaggerDocumentation: false })
  @ApiOkResponse({ description: 'Readiness: every dependency (the database) is up; the terminus health check result' })
  @ApiServiceUnavailableResponse({
    type: ErrorResponseDto,
    description: 'SERVICE_NOT_READY; details hold the health check result with the dependency that is down',
  })
  async getReadiness(): Promise<HealthCheckResult> {
    try {
      return await this.healthCheckService.check([() => this.typeOrmHealthIndicator.pingCheck('database')]);
    } catch (error) {
      if (error instanceof ServiceUnavailableException) {
        throw new ServiceNotReadyError(error.getResponse());
      }

      throw error;
    }
  }
}
