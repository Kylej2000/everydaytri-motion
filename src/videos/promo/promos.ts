import signedUpNowWhat from '../../../content/SignedUpNowWhat.json';
import {promoSchema, type PromoProps} from './schema';

/** Every promotional film. Add a content file and a line here. */
export const PROMOS: Record<string, PromoProps> = {
  SignedUpNowWhat: promoSchema.parse(signedUpNowWhat),
};
