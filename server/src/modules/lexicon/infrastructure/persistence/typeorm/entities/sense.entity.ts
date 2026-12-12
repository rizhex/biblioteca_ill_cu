import {
  Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne,
  OneToMany, PrimaryGeneratedColumn, UpdateDateColumn,
} from 'typeorm';
import { Sense } from '../../../../domain/models/sense.model';
import { LexicalEntryEntity } from './lexical-entry.entity';
import { GrammaticalCategoryEntity } from './grammatical-category.entity';
import { SemanticCategoryEntity } from './semantic-category.entity';
import { GeographicUsageEntity } from './geographic-usage.entity';
import { CrossReferenceEntity } from './cross-reference.entity';

@Entity('senses')
@Index('idx_senses_entry', ['entryId'])
export class SenseEntity implements Sense {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ name: 'entry_id', type: 'uuid' }) entryId: string;
  @ManyToOne(() => LexicalEntryEntity, (e) => e.senses, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'entry_id' }) entry: LexicalEntryEntity;

  @Column({ name: 'external_id', type: 'varchar', length: 50, nullable: true }) externalId: string | null;
  @Column({ name: 'sense_number', type: 'int' }) senseNumber: number;

  @Column({ name: 'grammatical_category_id', type: 'uuid', nullable: true }) grammaticalCategoryId: string | null;
  @ManyToOne(() => GrammaticalCategoryEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'grammatical_category_id' }) grammaticalCategory: GrammaticalCategoryEntity | null;

  @Column({ name: 'semantic_category_id', type: 'uuid', nullable: true }) semanticCategoryId: string | null;
  @ManyToOne(() => SemanticCategoryEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'semantic_category_id' }) semanticCategory: SemanticCategoryEntity | null;

  @Column({ name: 'geographic_usage_id', type: 'uuid', nullable: true }) geographicUsageId: string | null;
  @ManyToOne(() => GeographicUsageEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'geographic_usage_id' }) geographicUsage: GeographicUsageEntity | null;

  @Column({ name: 'definition_text', type: 'text', nullable: true }) definitionText: string | null;
  @Column({ type: 'text', nullable: true }) etymology: string | null;
  @Column({ name: 'definition_html', type: 'text', nullable: true }) definitionHtml: string | null;
  @Column({ name: 'usage_notes', type: 'text', nullable: true }) usageNotes: string | null;
  @Column({ name: 'legacy_id', type: 'bigint', nullable: true }) legacyId: string | null;

  @OneToMany(() => CrossReferenceEntity, (c) => c.sense) crossReferences: CrossReferenceEntity[];

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt: Date;
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' }) updatedAt: Date;
}
