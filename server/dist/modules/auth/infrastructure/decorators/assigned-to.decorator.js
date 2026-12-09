"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AssignedTo = exports.ASSIGNED_TO_KEY = void 0;
const common_1 = require("@nestjs/common");
exports.ASSIGNED_TO_KEY = 'assignedTo';
const AssignedTo = (paramName, kind = 'source') => (0, common_1.SetMetadata)(exports.ASSIGNED_TO_KEY, { paramName, kind });
exports.AssignedTo = AssignedTo;
//# sourceMappingURL=assigned-to.decorator.js.map