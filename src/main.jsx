import React from "react";
import ReactDOM from "react-dom/client";
import { Capacitor } from "@capacitor/core";
import App from "./App.jsx";
import { initNativeAuthListener } from "./lib/nativeAuth.js";
import "./index.css";

initNativeAuthListener();

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// Native splash (launchAutoHide: false in capacitor.config.json) bridges the
// gap up to first paint; the in-app Splash component takes it from there
// with its own branded fade, so hand off to it as soon as we've rendered.
if (Capacitor.isNativePlatform()) {
  import("@capacitor/splash-screen").then(({ SplashScreen }) => SplashScreen.hide());
}
