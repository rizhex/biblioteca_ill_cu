import { AtlasSettings } from '../entities';

export interface SettingsRepository {
  get(): Promise<AtlasSettings>;
  setPublic(isPublic: boolean): Promise<AtlasSettings>;
}

export const SETTINGS_REPOSITORY = Symbol('SettingsRepository');
