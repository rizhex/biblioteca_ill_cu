"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WidenGeoIso1796909294402 = void 0;
class WidenGeoIso1796909294402 {
    name = 'WidenGeoIso1796909294402';
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "dictionary_sources" DROP COLUMN "geo_iso"`);
        await queryRunner.query(`ALTER TABLE "dictionary_sources" ADD "geo_iso" character varying(100)`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "dictionary_sources" DROP COLUMN "geo_iso"`);
        await queryRunner.query(`ALTER TABLE "dictionary_sources" ADD "geo_iso" character varying(10)`);
    }
}
exports.WidenGeoIso1796909294402 = WidenGeoIso1796909294402;
//# sourceMappingURL=1796909294402-WidenGeoIso.js.map