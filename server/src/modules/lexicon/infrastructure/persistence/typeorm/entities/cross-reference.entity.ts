import {
  Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn,
} from 'typeorm';
import { CrossReference } from '../../../../domain/models/cross-reference.model';
import { SenseEntity } from './sense.entity';
import { HeadwordEntity } from './headword.entity';

@Entity('cross_references')
@Index('idx_cross_references_sense', ['senseId'])
@Index('idx_cross_references_target', ['targetHeadwordId'])
export class CrossReferenceEntity implements CrossReference {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ name: 'sense_id', type: 'uuid' }) senseId: string;
  @ManyToOne(() => SenseEntity, (s) => s.crossReferences, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'sense_id' }) sense: SenseEntity;

  @Column({ name: 'target_text', type: 'varchar', length: 255 }) targetText: string;

  @Column({ name: 'target_headword_id', type: 'uuid', nullable: true }) targetHeadwordId: string | null;
  @ManyToOne(() => HeadwordEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'target_headword_id' }) targetHeadword: HeadwordEntity | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt: Date;
}
