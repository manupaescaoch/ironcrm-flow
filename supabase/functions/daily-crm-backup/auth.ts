import { authorizeCronOnly } from '../_shared/cronAuth.ts';
/** Both existing scheduler keys are accepted without changing admin authorization. */
export function backupCronAuthorized(req: Request): boolean {
  return authorizeCronOnly(req).ok;
}