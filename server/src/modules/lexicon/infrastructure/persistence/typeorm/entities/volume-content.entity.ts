import {
  Column, CreateDateColumn, Entity, Index, JoinColumn,
  ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn,
} from 'typeorm';
import { VolumeEntity } from './volume.entity';

@Entity('volume_contents')
@Index('idx_volume_contents_volume', ['volumeId', 'type', 'position'])
export class VolumeContentEntity {
  @PrimaryGeneratedColumn('uuid') id: string;

  @Column({ name: 'volume_id', type: 'uuid' }) volumeId: string;
  @ManyToOne(() => VolumeEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'volume_id' }) volume: VolumeEntity;

  @Column({ type: 'varchar', length: 50 }) type: string;
  @Column({ type: 'varchar', length: 1024, nullable: true }) title: string | null;
  @Column({ type: 'text', nullable: true }) content: string | null;
  @Column({ type: 'int', default: 0 }) position: number;
  @Column({ type: 'boolean', default: true }) visible: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt: Date;
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' }) updatedAt: Date;
}
