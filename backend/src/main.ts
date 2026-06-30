import "reflect-metadata";
import { NestFactory } from "@nestjs/core";

import { AppModule } from "./app.module";

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  app.enableShutdownHooks();

  // SPA en otro origen durante desarrollo: habilitar CORS.
  app.enableCors({
    origin: process.env.CORS_ORIGIN ?? true,
  });

  const port = Number(process.env.PORT ?? 3000);
  await app.listen(port);
  console.log(`Microservicio de metas escuchando en :${port}`);
}

void bootstrap();
