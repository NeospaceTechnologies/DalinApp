/*
 * The Christmas and New Year look on the public website: snowfall, a greeting ribbon and
 * a Santa hat on the logo. It switches itself off after HOLIDAY_ENDS_AT, with no deploy
 * (the pieces that read the date are cached for a minute at most). The gift code it
 * shows comes from CURRENT_GIFT and disappears on its own date (src/lib/gift.ts).
 */

/** Last moment of the holiday look: 7 January 2027, 23:59:59 Lagos time. */
export const HOLIDAY_ENDS_AT = "2027-01-07T23:59:59+01:00";

/** True while the website should wear its Christmas and New Year look. */
export function holidayIsOn(now = Date.now()) {
  return now <= Date.parse(HOLIDAY_ENDS_AT);
}
