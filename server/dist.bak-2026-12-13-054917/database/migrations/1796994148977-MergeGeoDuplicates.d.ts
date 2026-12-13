import { MigrationInterface, QueryRunner } from 'typeorm';
export declare class MergeGeoDuplicates1796994148977 implements MigrationInterface {
    name: string;
    up(q: QueryRunner): Promise<void>;
    down(_q: QueryRunner): Promise<void>;
}
