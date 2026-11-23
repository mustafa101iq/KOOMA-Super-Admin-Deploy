import {supportApi} from '../../../core/api/features.live';
import {operationsApi} from '../../../core/api/operations.live';
export const supportService = {list: supportApi.list, summary: supportApi.summary, create: supportApi.create, get: supportApi.get, update: supportApi.update, reply: supportApi.reply, staff: operationsApi.staff};
