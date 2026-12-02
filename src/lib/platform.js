import { Capacitor } from "@capacitor/core";

/** True inside the native Android (or iOS, if ever added) Capacitor shell —
 * false for the web app / installed PWA, where nothing here should change. */
export function isNative() {
  return Capacitor.isNativePlatform();
}
