// ============================================================================
// main.jsx — Entry point of our React Website
// It grabs the <div id="root"> from index.html and renders <App /> inside it.
// ============================================================================
import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import "./App.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
