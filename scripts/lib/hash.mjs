import { createHash } from 'node:crypto';
import fs from 'node:fs';
/** A short fingerprint of a file's contents: the game asks for file.glb?v=<this>. */
export const hashOf = (file) => createHash('sha1').update(fs.readFileSync(file)).digest('hex').slice(0, 8);
