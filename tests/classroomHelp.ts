import { grantTicket } from '../src/family/family';
/** A train ticket, as a grown-up would give one. */
export const addTicketForTest = (key: string) => grantTicket(key, 20);
