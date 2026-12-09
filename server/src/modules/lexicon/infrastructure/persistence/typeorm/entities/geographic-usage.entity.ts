import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';
import { GeographicUsage } from '../../../../domain/models/catalog.model';

@Entity('geographic_usages')
@Index('uq_geographic_usages_code', ['code'], { unique: true })
export class GeographicUsageEntity implements GeographicUsage {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ type: 'varchar', length: 100 }) code: string;
  @Column({ type: 'varchar', length: 150 }) label: string;
}
