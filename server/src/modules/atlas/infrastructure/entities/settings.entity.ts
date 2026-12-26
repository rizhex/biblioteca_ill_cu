import { Entity, PrimaryColumn, Column } from 'typeorm';

@Entity({ schema: 'atlas', name: 'settings' })
export class AtlasSettingsEntity {
  @PrimaryColumn({ name: 'id', type: 'integer' })
  id: number;

  @Column({ name: 'is_public', type: 'boolean', default: false })
  isPublic: boolean;

  @Column({ name: 'updated_at', type: 'timestamp' })
  updatedAt: Date;
}
