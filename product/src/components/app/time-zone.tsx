"use client";

import { createContext, useContext } from "react";

/*
 * The couple's time zone (couples.time_zone), so times show the same on the
 * server and in the browser, wherever either of them is.
 */

const TimeZoneContext = createContext("UTC");

export function TimeZoneProvider({ zone, children }: { zone: string; children: React.ReactNode }) {
  return <TimeZoneContext.Provider value={zone}>{children}</TimeZoneContext.Provider>;
}

export function useTimeZone() {
  return useContext(TimeZoneContext);
}

const cache = new Map<string, Intl.DateTimeFormat>();

/** A cached Intl.DateTimeFormat for this locale, zone and options. */
export function dtf(locale: string, zone: string, options: Intl.DateTimeFormatOptions = {}) {
  const key = `${locale}|${zone}|${JSON.stringify(options)}`;
  let f = cache.get(key);
  if (!f) {
    try {
      f = new Intl.DateTimeFormat(locale, { ...options, timeZone: zone });
    } catch {
      f = new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" });
    }
    cache.set(key, f);
  }
  return f;
}
