// Accepts 03012345678, 0301-2345678, +92 301 2345678 and 00923012345678.
export const PHONE_PATTERN =
  /^(?:03\d{9}|03\d{2}[-\s]?\d{7}|(?:\+92|0092)[-\s]?\d{3}[-\s]?\d{7})$/;

export const ADMIN_COOKIE = "admin_session";

export const STORE_NAME = process.env.NEXT_PUBLIC_STORE_NAME || "ABBASI COMMUNICATION";
