import type {StaffRole} from '../../../core/auth/roles';
export type StaffForm={name:string;username:string;phone:string;password:string;role:StaffRole};
export const empty:StaffForm={name:'',username:'',phone:'',password:'',role:'ops' as StaffRole};
