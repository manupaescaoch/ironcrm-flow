import { authorizeCronOnly } from '../_shared/cronAuth.ts';
/** Both existing scheduler keys are accepted without changing admin authorization. */
export async function backupCronAuthorized(req: Request): Promise<boolean> {
  return (await authorizeCronOnly(req)).ok;
}