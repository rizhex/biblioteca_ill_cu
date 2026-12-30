import {
  BadRequestException, Injectable, NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { LexicalEntryEntity } from '../../infrastructure/persistence/typeorm/entities/lexical-entry.entity';
import { HeadwordEntity } from '../../infrastructure/persistence/typeorm/entities/headword.entity';
import { SenseEntity } from '../../infrastructure/persistence/typeorm/entities/sense.entity';
import { CrossReferenceEntity } from '../../infrastructure/persistence/typeorm/entities/cross-reference.entity';
import { DictionarySourceEntity } from '../../infrastructure/persistence/typeorm/entities/dictionary-source.entity';
import { CatalogService } from './catalog.service';
import { CreateEntryDto } from '../dto/write/create-entry.dto';
import { UpdateEntryDto } from '../dto/write/update-entry.dto';
import { CreateHeadwordDto } from '../dto/write/create-headword.dto';
import { UpdateHeadwordDto } from '../dto/write/update-headword.dto';
import { CreateSenseDto } from '../dto/write/create-sense.dto';
import { UpdateSenseDto } from '../dto/write/update-sense.dto';
import { CreateCrossReferenceDto } from '../dto/write/create-cross-reference.dto';
import { UpdateSourceDto } from '../dto/write/update-source.dto';

@Injectable()
export class LexiconWriteService {
  constructor(
    @InjectRepository(DictionarySourceEntity)
    private readonly sourcesRepo: Repository<DictionarySourceEntity>,
    @InjectRepository(LexicalEntryEntity)
    private readonly entriesRepo: Repository<LexicalEntryEntity>,
    @InjectRepository(HeadwordEntity)
    private readonly headwordsRepo: Repository<HeadwordEntity>,
    @InjectRepository(SenseEntity)
    private readonly sensesRepo: Repository<SenseEntity>,
    @InjectRepository(CrossReferenceEntity)
    private readonly refsRepo: Repository<CrossReferenceEntity>,
    private readonly catalogs: CatalogService,
  ) {}

  // ------------- SOURCES -------------

  async updateSource(sourceId: string, dto: UpdateSourceDto): Promise<DictionarySourceEntity> {
    const source = await this.sourcesRepo.findOne({ where: { id: sourceId } });
    if (!source) throw new NotFoundException(`Source ${sourceId} no encontrado`);
    if (dto.title !== undefined) source.title = dto.title;
    if (dto.fullTitle !== undefined) source.fullTitle = dto.fullTitle;
    if (dto.authorName !== undefined) source.authorName = dto.authorName;
    if (dto.publisher !== undefined) source.publisher = dto.publisher;
    if (dto.publishingPlace !== undefined) source.publishingPlace = dto.publishingPlace;
    if (dto.publishingDate !== undefined) source.publishingDate = dto.publishingDate;
    if (dto.remarks !== undefined) source.remarks = dto.remarks;
    if (dto.description !== undefined) source.description = dto.description;
    if (dto.volumeId !== undefined) source.volumeId = dto.volumeId;
    return this.sourcesRepo.save(source);
  }

  async deleteSource(sourceId: string): Promise<void> {
    const source = await this.sourcesRepo.findOne({ where: { id: sourceId } });
    if (!source) throw new NotFoundException(`Source ${sourceId} no encontrado`);
    await this.sourcesRepo.remove(source); // CASCADE limpia entries → headwords/senses → refs
  }

  // ------------- ENTRIES -------------

  async createEntry(sourceId: string, dto: CreateEntryDto): Promise<LexicalEntryEntity> {
    const source = await this.sourcesRepo.findOne({ where: { id: sourceId } });
    if (!source) throw new NotFoundException(`Source ${sourceId} no encontrado`);

    if (dto.parentId) {
      const parent = await this.entriesRepo.findOne({ where: { id: dto.parentId } });
      if (!parent) throw new BadRequestException(`Parent ${dto.parentId} no existe`);
      if (parent.sourceId !== sourceId) {
        throw new BadRequestException('El parent pertenece a otro diccionario');
      }
    }

    const nextOrder = await this.nextSortOrder(sourceId);

    const entry = await this.entriesRepo.save(
      this.entriesRepo.create({
        sourceId,
        externalId: null,
        parentId: dto.parentId ?? null,
        sortOrder: nextOrder,
        infoText: dto.infoText ?? null,
        rawXml: null,
        manuallyEdited: true,
      }),
    );

    await this.headwordsRepo.save(
      this.headwordsRepo.create({
        entryId: entry.id,
        displayForm: dto.headword.trim(),
        regForm: dto.regForm?.trim() || null,
        position: 0,
      }),
    );

    if (dto.senses?.length) {
      for (const s of dto.senses) {
        await this.createSenseInternal(entry.id, s);
      }
    }

    return entry;
  }

  async updateEntry(entryId: string, dto: UpdateEntryDto): Promise<LexicalEntryEntity> {
    const entry = await this.entriesRepo.findOne({ where: { id: entryId } });
    if (!entry) throw new NotFoundException(`Entry ${entryId} no encontrada`);
    if (dto.infoText !== undefined) entry.infoText = dto.infoText;
    entry.manuallyEdited = true;
    return this.entriesRepo.save(entry);
  }

  async deleteEntry(entryId: string): Promise<void> {
    const entry = await this.entriesRepo.findOne({ where: { id: entryId } });
    if (!entry) throw new NotFoundException(`Entry ${entryId} no encontrada`);
    await this.deleteEntryRecursive(entryId);
  }

  private async deleteEntryRecursive(entryId: string): Promise<void> {
    const children = await this.entriesRepo.find({ where: { parentId: entryId } });
    for (const child of children) {
      await this.deleteEntryRecursive(child.id);
    }
    await this.entriesRepo.delete(entryId); // CASCADE en senses/headwords
  }

  // ------------- HEADWORDS -------------

  async createHeadword(entryId: string, dto: CreateHeadwordDto): Promise<HeadwordEntity> {
    const entry = await this.entriesRepo.findOne({ where: { id: entryId } });
    if (!entry) throw new NotFoundException(`Entry ${entryId} no encontrada`);

    const position =
      dto.position ??
      ((await this.headwordsRepo.maximum('position', { entryId })) ?? -1) + 1;

    const hw = await this.headwordsRepo.save(
      this.headwordsRepo.create({
        entryId,
        displayForm: dto.displayForm.trim(),
        regForm: dto.regForm?.trim() || null,
        position,
      }),
    );
    await this.markEdited(entryId);
    return hw;
  }

  async updateHeadword(headwordId: string, dto: UpdateHeadwordDto): Promise<HeadwordEntity> {
    const hw = await this.headwordsRepo.findOne({ where: { id: headwordId } });
    if (!hw) throw new NotFoundException(`Headword ${headwordId} no encontrado`);
    if (dto.displayForm !== undefined) hw.displayForm = dto.displayForm.trim();
    if (dto.regForm !== undefined) hw.regForm = dto.regForm?.trim() || null;
    if (dto.position !== undefined) hw.position = dto.position;
    const saved = await this.headwordsRepo.save(hw);
    await this.markEdited(hw.entryId);
    return saved;
  }

  async deleteHeadword(headwordId: string): Promise<void> {
    const hw = await this.headwordsRepo.findOne({ where: { id: headwordId } });
    if (!hw) throw new NotFoundException(`Headword ${headwordId} no encontrado`);
    await this.headwordsRepo.delete(headwordId);
    await this.markEdited(hw.entryId);
  }

  // ------------- SENSES -------------

  async createSense(entryId: string, dto: CreateSenseDto): Promise<SenseEntity> {
    const entry = await this.entriesRepo.findOne({ where: { id: entryId } });
    if (!entry) throw new NotFoundException(`Entry ${entryId} no encontrada`);
    const sense = await this.createSenseInternal(entryId, dto);
    await this.markEdited(entryId);
    return sense;
  }

  private async createSenseInternal(entryId: string, dto: CreateSenseDto): Promise<SenseEntity> {
    const gram = await this.catalogs.upsertGrammatical(dto.grammaticalCategory ?? null);
    const sem = await this.catalogs.upsertSemantic(dto.semanticCategory ?? null);
    const geo = await this.catalogs.upsertGeographic(dto.geographicUsage ?? null);

    const sense = await this.sensesRepo.save(
      this.sensesRepo.create({
        entryId,
        externalId: null,
        senseNumber: dto.senseNumber,
        grammaticalCategoryId: gram,
        semanticCategoryId: sem,
        geographicUsageId: geo,
        definitionText: dto.definitionText ?? null,
        etymology: dto.etymology ?? null,
      }),
    );

    if (dto.crossReferences?.length) {
      for (const target of dto.crossReferences) {
        await this.refsRepo.save(
          this.refsRepo.create({
            senseId: sense.id,
            targetText: target.trim(),
            targetHeadwordId: null,
          }),
        );
      }
    }
    return sense;
  }

  async updateSense(senseId: string, dto: UpdateSenseDto): Promise<SenseEntity> {
    const sense = await this.sensesRepo.findOne({ where: { id: senseId } });
    if (!sense) throw new NotFoundException(`Sense ${senseId} no encontrado`);

    if (dto.senseNumber !== undefined) sense.senseNumber = dto.senseNumber;
    if (dto.grammaticalCategory !== undefined) {
      sense.grammaticalCategoryId = dto.grammaticalCategory
        ? await this.catalogs.upsertGrammatical(dto.grammaticalCategory)
        : null;
    }
    if (dto.semanticCategory !== undefined) {
      sense.semanticCategoryId = dto.semanticCategory
        ? await this.catalogs.upsertSemantic(dto.semanticCategory)
        : null;
    }
    if (dto.geographicUsage !== undefined) {
      sense.geographicUsageId = dto.geographicUsage
        ? await this.catalogs.upsertGeographic(dto.geographicUsage)
        : null;
    }
    if (dto.definitionText !== undefined) sense.definitionText = dto.definitionText;
    if (dto.etymology !== undefined) sense.etymology = dto.etymology;

    const saved = await this.sensesRepo.save(sense);
    await this.markEdited(sense.entryId);
    return saved;
  }

  async deleteSense(senseId: string): Promise<void> {
    const sense = await this.sensesRepo.findOne({ where: { id: senseId } });
    if (!sense) throw new NotFoundException(`Sense ${senseId} no encontrado`);
    await this.sensesRepo.delete(senseId);
    await this.markEdited(sense.entryId);
  }

  // ------------- CROSS-REFERENCES -------------

  async createCrossReference(
    senseId: string,
    dto: CreateCrossReferenceDto,
  ): Promise<CrossReferenceEntity> {
    const sense = await this.sensesRepo.findOne({ where: { id: senseId } });
    if (!sense) throw new NotFoundException(`Sense ${senseId} no encontrado`);

    const ref = await this.refsRepo.save(
      this.refsRepo.create({
        senseId,
        targetText: dto.targetText.trim(),
        targetHeadwordId: null,
      }),
    );
    await this.markEdited(sense.entryId);
    return ref;
  }

  async deleteCrossReference(refId: string): Promise<void> {
    const ref = await this.refsRepo.findOne({ where: { id: refId } });
    if (!ref) throw new NotFoundException(`CrossReference ${refId} no encontrada`);
    const sense = await this.sensesRepo.findOne({ where: { id: ref.senseId } });
    await this.refsRepo.delete(refId);
    if (sense) await this.markEdited(sense.entryId);
  }

  // ------------- helpers -------------

  private async markEdited(entryId: string): Promise<void> {
    await this.entriesRepo.update(entryId, { manuallyEdited: true });
  }

  private async nextSortOrder(sourceId: string): Promise<number> {
    const max = await this.entriesRepo.maximum('sortOrder', { sourceId });
    return (max ?? -1) + 1;
  }
}
