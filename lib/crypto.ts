import { createHash } from 'crypto';

export function hashInviteId(inviteId: string): string {
  if (!inviteId || typeof inviteId !== 'string') {
    throw new Error("Invalid inviteId provided");
  }
  const salt = process.env.INVITE_SALT;
  if (!salt) {
    throw new Error("INVITE_SALT is not defined in your .env file");
  }
  return createHash('sha256').update(inviteId + salt).digest('hex');
}
