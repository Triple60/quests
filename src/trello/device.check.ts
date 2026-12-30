import type * as Browser from './device';
import type * as Phone from './device.ios';

/** Fails to compile if the two versions drift apart. */
export type Same = [Browserlike<typeof Phone>, Browserlike<typeof Browser>];
type Browserlike<T extends typeof Browser> = T;
