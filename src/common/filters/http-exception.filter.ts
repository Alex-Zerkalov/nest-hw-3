import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { ErrorResponseDto } from '../error-response.dto.js';

/**
 * Приводить усі помилки до структури { statusCode, message, path }.
 * Непередбачені помилки дають 500 без деталей, подробиці йдуть у лог.
 */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const body: ErrorResponseDto = {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      message: 'Внутрішня помилка сервера',
      path: http.getRequest<Request>().originalUrl,
    };

    if (exception instanceof HttpException) {
      body.statusCode = exception.getStatus();
      body.message = this.getMessage(exception);
    } else {
      this.logger.error(exception);
    }

    http.getResponse<Response>().status(body.statusCode).json(body);
  }

  private getMessage(exception: HttpException): string | string[] {
    const response = exception.getResponse();
    if (typeof response === 'object' && 'message' in response) {
      return response.message as string | string[];
    }
    return exception.message;
  }
}
