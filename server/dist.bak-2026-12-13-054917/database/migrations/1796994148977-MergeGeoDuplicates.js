"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MergeGeoDuplicates1796994148977 = void 0;
class MergeGeoDuplicates1796994148977 {
    name = 'MergeGeoDuplicates1796994148977';
    async up(q) {
        const [cuba] = (await q.query(`SELECT id FROM geographic_usages WHERE code = 'Cuba' LIMIT 1`));
        if (!cuba)
            throw new Error('No existe el canónico "Cuba"');
        for (const bad of ['cuba', 'Cubha']) {
            const rows = await q.query(`SELECT id FROM geographic_usages WHERE code = $1 AND id <> $2`, [bad, cuba.id]);
            for (const { id } of rows) {
                await q.query(`UPDATE senses SET geographic_usage_id = $1 WHERE geographic_usage_id = $2`, [cuba.id, id]);
                await q.query(`DELETE FROM geographic_usages WHERE id = $1`, [id]);
            }
        }
    }
    async down(_q) {
    }
}
exports.MergeGeoDuplicates1796994148977 = MergeGeoDuplicates1796994148977;
//# sourceMappingURL=1796994148977-MergeGeoDuplicates.js.map