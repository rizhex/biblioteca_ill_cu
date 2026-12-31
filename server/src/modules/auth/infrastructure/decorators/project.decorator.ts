import { SetMetadata } from '@nestjs/common';

export const PROJECT_KEY = 'project';
export const Project = (project: string) => SetMetadata(PROJECT_KEY, project);
