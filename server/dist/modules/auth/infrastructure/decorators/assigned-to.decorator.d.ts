export type AssignedResource = 'source' | 'entry' | 'sense' | 'headword' | 'crossReference';
export interface AssignedToMetadata {
    paramName: string;
    kind: AssignedResource;
}
export declare const ASSIGNED_TO_KEY = "assignedTo";
export declare const AssignedTo: (paramName: string, kind?: AssignedResource) => import("@nestjs/common", { with: { "resolution-mode": "import" } }).CustomDecorator<string>;
