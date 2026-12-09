import {
  Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne,
  PrimaryGeneratedColumn, UpdateDateColumn,
} from 'typeorm';
import { Headword } from '../../../../domain/models/headword.model';
import { LexicalEntryEntity } from './lexical-entry.entity';

@Entity('headwords')
@Index('idx_headwords_entry', ['entryId'])
@Index('idx_headwords_display', ['displayForm'])
@Index('idx_headwords_display_trgm', { synchronize: false })
export class HeadwordEntity implements Headword {
  @PrimaryGeneratedColumn('uuid') id: string;

  @Column({ name: 'entry_id', type: 'uuid' }) entryId: string;
  @ManyToOne(() => LexicalEntryEntity, (e) => e.headwords, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'entry_id' }) entry: LexicalEntryEntity;

  @Column({ name: 'reg_form', type: 'varchar', length: 255, nullable: true }) regForm: string | null;
  @Column({ name: 'display_form', type: 'varchar', length: 500 }) displayForm: string;
  @Column({ type: 'int' }) position: number;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt: Date;
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' }) updatedAt: Date;
}
