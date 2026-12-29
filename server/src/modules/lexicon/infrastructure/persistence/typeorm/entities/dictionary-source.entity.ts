import {
  Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne,
  OneToMany, PrimaryGeneratedColumn, UpdateDateColumn,
} from 'typeorm';
import { DictionarySource } from '../../../../domain/models/dictionary-source.model';
import { LexicalEntryEntity } from './lexical-entry.entity';
import { UserEntity } from '../../../../../auth/infrastructure/persistence/typeorm/entities/user.entity';
import { VolumeEntity } from './volume.entity';

@Entity('dictionary_sources')
@Index('idx_dictionary_sources_assigned', ['assignedEditorId'])
@Index('idx_dictionary_sources_volume', ['volumeId'])
@Index('uq_dictionary_sources_external', ['externalId'], { unique: true })
export class DictionarySourceEntity implements DictionarySource {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ type: 'varchar', length: 500, nullable: true }) title: string | null;
  @Column({ type: 'text', nullable: true }) fullTitle: string | null;
  @Column({ name: 'original_date_cent', type: 'varchar', length: 20, nullable: true }) originalDateCent: string | null;
  @Column({ name: 'publishing_place', type: 'varchar', length: 255, nullable: true }) publishingPlace: string | null;
  @Column({ type: 'varchar', length: 255, nullable: true }) publisher: string | null;
  @Column({ name: 'publishing_date', type: 'varchar', length: 50, nullable: true }) publishingDate: string | null;
  @Column({ name: 'dict_edition', type: 'varchar', length: 100, nullable: true }) dictEdition: string | null;
  @Column({ name: 'dict_src_url', type: 'varchar', length: 500, nullable: true }) dictSrcUrl: string | null;
  @Column({ name: 'geo_iso', type: 'varchar', length: 100, nullable: true }) geoIso: string | null;
  @Column({ type: 'text', nullable: true }) remarks: string | null;
  @Column({ name: 'project_name', type: 'varchar', length: 255, nullable: true }) projectName: string | null;
  @Column({ name: 'transcription_author', type: 'varchar', length: 255, nullable: true }) transcriptionAuthor: string | null;
  @Column({ name: 'transcription_date', type: 'varchar', length: 50, nullable: true }) transcriptionDate: string | null;
  @Column({ name: 'revision_author', type: 'varchar', length: 255, nullable: true }) revisionAuthor: string | null;
  @Column({ name: 'revision_date', type: 'varchar', length: 50, nullable: true }) revisionDate: string | null;
  @Column({ type: 'text', nullable: true }) description: string | null;
  @Column({ name: 'file_name', type: 'varchar', length: 255, nullable: true }) fileName: string | null;
  @Column({ name: 'external_id', type: 'varchar', length: 50, nullable: true }) externalId: string | null;
  @Column({ name: 'author_name', type: 'varchar', length: 255, nullable: true }) authorName: string | null;
  @Column({ name: 'cover_filename', type: 'varchar', length: 255, nullable: true }) coverFilename: string | null;
  @Column({ name: 'author_photo_filename', type: 'varchar', length: 255, nullable: true }) authorPhotoFilename: string | null;

  @Column({ name: 'assigned_editor_id', type: 'uuid', nullable: true }) assignedEditorId: string | null;
  @ManyToOne(() => UserEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'assigned_editor_id' }) assignedEditor: UserEntity | null;

  @Column({ name: 'volume_id', type: 'uuid', nullable: true }) volumeId: string | null;
  @ManyToOne(() => VolumeEntity, (v) => v.sources, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'volume_id' }) volume: VolumeEntity | null;

  @OneToMany(() => LexicalEntryEntity, (e) => e.source) entries: LexicalEntryEntity[];

  @Column({ name: 'is_published', type: 'boolean', default: false }) isPublished: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt: Date;
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' }) updatedAt: Date;
}
