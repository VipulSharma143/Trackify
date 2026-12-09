import packageJson from '../../package.json';
import { SYNCED_BUILD_NUMBER } from './changelog';

export const APP_NAME = 'Trackify';
export const APP_VERSION: string = packageJson.version;
export const APP_BUILD_NUMBER: number = SYNCED_BUILD_NUMBER;
