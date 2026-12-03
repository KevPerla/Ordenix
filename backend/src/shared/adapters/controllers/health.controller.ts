import { Controller, Get, HttpCode, HttpStatus, Res } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { DataSource } from 'typeorm';

const LIMITE_BASE_DATOS_MS = 2_000;

type EstadoComponente = 'up' | 'down';

interface Comprobacion {
  estado: EstadoComponente;
  latenciaMs?: number;
  detalle?: string;
}

interface ReporteSalud {
  estado: 'ok' | 'degradado';
  tiempo: string;
  uptimeSegundos: number;
  comprobaciones: Record<string, Comprobacion>;
}

@ApiTags('Salud')
@Controller('health')
export class HealthController {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  @Get()
  @ApiOperation({ summary: 'Resumen de salud: API y base de datos' })
  async resumen(): Promise<ReporteSalud> {
    return this.reporte({ baseDatos: await this.comprobarBaseDatos() });
  }

  @Get('live')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Liveness: el proceso responde' })
  vivo(): ReporteSalud {
    return this.reporte({
      proceso: { estado: 'up', detalle: `memoria ${Math.round(process.memoryUsage().rss / 1e6)} MB` },
    });
  }

  @Get('ready')
  @ApiOperation({ summary: 'Readiness: lista para recibir tráfico (base de datos disponible)' })
  async listo(@Res({ passthrough: true }) respuesta: Response): Promise<ReporteSalud> {
    const reporte = this.reporte({ baseDatos: await this.comprobarBaseDatos() });

    if (reporte.estado !== 'ok') {
      respuesta.status(HttpStatus.SERVICE_UNAVAILABLE);
    }

    return reporte;
  }

  private reporte(comprobaciones: Record<string, Comprobacion>): ReporteSalud {
    const todasArriba = Object.values(comprobaciones).every((c) => c.estado === 'up');

    return {
      estado: todasArriba ? 'ok' : 'degradado',
      tiempo: new Date().toISOString(),
      uptimeSegundos: Math.round(process.uptime()),
      comprobaciones,
    };
  }

  private async comprobarBaseDatos(): Promise<Comprobacion> {
    const inicio = Date.now();

    try {
      await Promise.race([
        this.dataSource.query('SELECT 1'),
        new Promise((_, rechazar) =>
          setTimeout(() => rechazar(new Error('tiempo de espera agotado')), LIMITE_BASE_DATOS_MS),
        ),
      ]);

      return { estado: 'up', latenciaMs: Date.now() - inicio };
    } catch (error: unknown) {
      return {
        estado: 'down',
        latenciaMs: Date.now() - inicio,
        detalle: error instanceof Error ? error.message : 'sin conexión',
      };
    }
  }
}
