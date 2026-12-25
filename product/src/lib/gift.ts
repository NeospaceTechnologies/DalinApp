import { z } from "zod";

/*
 * Gift codes stretch a couple's free trial to a fixed date (migration 0008). The codes
 * and their dates live in the database (private.gift_codes); this file only has the
 * current giveaway for copy, and the messages for each answer of redeem_gift_code().
 */

/** The giveaway shown on the sign-up page. Dates must match private.gift_codes. */
export const CURRENT_GIFT = {
  code: "DALINXMAS",
  until: "7 January",
  redeemBy: "4 January",
  /** After this, the sign-up page stops mentioning it (the database refuses it too). */
  endsAt: "2027-01-04T23:59:59+01:00",
} as const;

/** True while the current giveaway can still be used. */
export function giftIsOn(now = Date.now()) {
  return now < Date.parse(CURRENT_GIFT.endsAt);
}

/** Optional code field: empty becomes null; letters, digits and dashes, any case. */
export const giftCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .max(24, "That gift code is too long.")
  .regex(/^[A-Z0-9-]*$/, "A gift code has only letters and numbers.")
  .transform((v) => v || null);

export type GiftResult =
  "applied" | "no_couple" | "invalid" | "expired" | "used_up" | "already_used" | "paid";

export const GIFT_MESSAGES: Record<Exclude<GiftResult, "applied">, string> = {
  no_couple: "Set up your space first, then add the gift code on Plan & billing.",
  invalid: "That gift code doesn't exist. Check the spelling.",
  expired: "That gift code has ended.",
  used_up: "That gift code has been used up.",
  already_used: "Your space has already used a gift code.",
  paid: "You already have a plan, so the gift code isn't needed.",
};
