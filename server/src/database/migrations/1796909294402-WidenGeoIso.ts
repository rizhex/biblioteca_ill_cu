import { MigrationInterface, QueryRunner } from "typeorm";

export class WidenGeoIso1796909294402 implements MigrationInterface {
    name = 'WidenGeoIso1796909294402'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "dictionary_sources" DROP COLUMN "geo_iso"`);
        await queryRunner.query(`ALTER TABLE "dictionary_sources" ADD "geo_iso" character varying(100)`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "dictionary_sources" DROP COLUMN "geo_iso"`);
        await queryRunner.query(`ALTER TABLE "dictionary_sources" ADD "geo_iso" character varying(10)`);
    }

}
