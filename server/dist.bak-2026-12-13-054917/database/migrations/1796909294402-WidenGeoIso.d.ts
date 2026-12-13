import { MigrationInterface, QueryRunner } from "typeorm";
export declare class WidenGeoIso1796909294402 implements MigrationInterface {
    name: string;
    up(queryRunner: QueryRunner): Promise<void>;
    down(queryRunner: QueryRunner): Promise<void>;
}
