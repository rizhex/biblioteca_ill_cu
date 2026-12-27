import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DigecuController } from './digecu.controller';
import { DigecuWriteController } from './digecu-write.controller';
import { DigecuService } from './digecu.service';
import { DigecuWriteService } from './digecu-write.service';
import { DigecuAtlasController } from './digecu-atlas.controller';
import { DigecuPaginasController } from './digecu-paginas.controller';
import { DigecuPaginasService } from './digecu-paginas.service';
import { DigecuAtlasService } from './digecu-atlas.service';
import { Lema, MarcaGramatical, Lexicotema } from './infrastructure/persistence/typeorm/entities/entities-lema';
import { Compuesto, Variante, Geosinonimo, Unidad, Definicion } from './infrastructure/persistence/typeorm/entities/entities-lexico';
import { Provincia, Municipio, Localidad } from './infrastructure/persistence/typeorm/entities/entities-geografia';
import { Lexicopregunta, DefinicionGeosinonimo, DefinicionLocalidad, DefinicionVariante, Repertorio } from './infrastructure/persistence/typeorm/entities/entities-relaciones';

@Module({
  imports: [TypeOrmModule.forFeature([
    Lema, MarcaGramatical, Lexicotema,
    Compuesto, Variante, Geosinonimo, Unidad, Definicion,
    Provincia, Municipio, Localidad,
    Lexicopregunta, DefinicionGeosinonimo, DefinicionLocalidad, DefinicionVariante, Repertorio,
  ])],
  controllers: [DigecuController, DigecuWriteController, DigecuAtlasController, DigecuPaginasController],
  providers: [DigecuService, DigecuWriteService, DigecuAtlasService, DigecuPaginasService],
})
export class DigecuModule {}
