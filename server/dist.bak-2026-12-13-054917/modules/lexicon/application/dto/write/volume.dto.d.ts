export declare class CreateVolumeDto {
    title: string;
    slug: string;
    description?: string | null;
    methodology?: string | null;
    sortOrder?: number;
}
declare const UpdateVolumeDto_base: import("@nestjs/common", { with: { "resolution-mode": "import" } }).Type<Partial<CreateVolumeDto>>;
export declare class UpdateVolumeDto extends UpdateVolumeDto_base {
}
export {};
