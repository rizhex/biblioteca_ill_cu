import {
  Column, CreateDateColumn, Entity, Index, OneToMany,
  PrimaryGeneratedColumn, UpdateDateColumn,
} from 'typeorm';
import { Volume } from '../../../../domain/models/volume.model';
import { DictionarySourceEntity } from './dictionary-source.entity';

@Entity('volumes')
@Index('uq_volumes_slug', ['slug'], { unique: true })
export class VolumeEntity implements Volume {
  @PrimaryGeneratedColumn('uuid') id: string;

  @Column({ type: 'varchar', length: 255 }) title: string;
  @Column({ type: 'varchar', length: 50 }) slug: string;
  @Column({ type: 'text', nullable: true }) description: string | null;
  @Column({ type: 'text', nullable: true }) methodology: string | null;
  @Column({ name: 'sort_order', type: 'int', default: 0 }) sortOrder: number;

  @OneToMany(() => DictionarySourceEntity, (s) => s.volume) sources: DictionarySourceEntity[];

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt: Date;
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' }) updatedAt: Date;
}
