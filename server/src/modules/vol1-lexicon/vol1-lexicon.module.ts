import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Vol1LexiconController } from './vol1-lexicon.controller';
import { Vol1LexiconService } from './vol1-lexicon.service';
import { Vol1PdfService } from './vol1-pdf.service';
import { Vol1LemaEntity } from './infrastructure/persistence/typeorm/entities/vol1-lema.entity';
import { Vol1DefinicionEntity } from './infrastructure/persistence/typeorm/entities/vol1-definicion.entity';
import { Vol1MarcaEntity } from './infrastructure/persistence/typeorm/entities/vol1-marca.entity';
import { Vol1TextoEstaticoEntity } from './infrastructure/persistence/typeorm/entities/vol1-texto-estatico.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Vol1LemaEntity,
      Vol1DefinicionEntity,
      Vol1MarcaEntity,
      Vol1TextoEstaticoEntity,
    ]),
  ],
  controllers: [Vol1LexiconController],
  providers: [Vol1LexiconService, Vol1PdfService],
})
export class Vol1LexiconModule {}
