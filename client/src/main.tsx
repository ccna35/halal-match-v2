import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import { ToastProvider } from "./components/Toaster";
import Notifications from "./components/Notifications";
import { BrowserRouter } from "react-router-dom";

createRoot(document.getElementById("root")!).render(
  <ToastProvider>
    <Notifications />
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </ToastProvider>
);
