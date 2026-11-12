import {settingsApi} from '../../../core/api/platform.settings';
import {platformService} from '../../../core/api/platform.service';
export const settingsService={read:settingsApi.read,update:settingsApi.update,plans:platformService.plans};
