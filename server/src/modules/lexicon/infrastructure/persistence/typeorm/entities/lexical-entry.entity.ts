import {
  Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne,
  OneToMany, PrimaryGeneratedColumn, UpdateDateColumn,
} from 'typeorm';
import { LexicalEntry } from '../../../../domain/models/lexical-entry.model';
import { DictionarySourceEntity } from './dictionary-source.entity';
import { HeadwordEntity } from './headword.entity';
import { SenseEntity } from './sense.entity';

@Entity('lexical_entries')
@Index('uq_lexical_entries_source_external', ['sourceId', 'externalId'], { unique: true })
@Index('idx_lexical_entries_parent', ['parentId'])
export class LexicalEntryEntity implements LexicalEntry {
  @PrimaryGeneratedColumn('uuid') id: string;

  @Column({ name: 'source_id', type: 'uuid' }) sourceId: string;
  @ManyToOne(() => DictionarySourceEntity, (s) => s.entries, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'source_id' }) source: DictionarySourceEntity;

  @Column({ name: 'external_id', type: 'varchar', length: 50, nullable: true }) externalId: string | null;

  @Column({ name: 'parent_id', type: 'uuid', nullable: true }) parentId: string | null;
  @ManyToOne(() => LexicalEntryEntity, (e) => e.children, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'parent_id' }) parent: LexicalEntryEntity | null;
  @OneToMany(() => LexicalEntryEntity, (e) => e.parent) children: LexicalEntryEntity[];

  @Column({ name: 'sort_order', type: 'int' }) sortOrder: number;
  @Column({ name: 'info_text', type: 'text', nullable: true }) infoText: string | null;
  @Column({ name: 'raw_xml', type: 'text', nullable: true }) rawXml: string | null;
  @Column({ name: 'manually_edited', type: 'boolean', default: false }) manuallyEdited: boolean;

  @Column({ name: 'legacy_id', type: 'bigint', nullable: true }) legacyId: string | null;

  @OneToMany(() => HeadwordEntity, (h) => h.entry) headwords: HeadwordEntity[];
  @OneToMany(() => SenseEntity, (s) => s.entry) senses: SenseEntity[];

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt: Date;
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' }) updatedAt: Date;
}
