import React from "react";
import ReactDOM from "react-dom/client";
import { Provider } from "react-redux";
import { Toaster } from "react-hot-toast";
import store from "./store";
import App from "./App";
import "./styles/globals.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <Provider store={store}>
      <App />
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: "#1E2440",
            color: "#E8EAF0",
            border: "1px solid rgba(255,255,255,0.12)",
            borderRadius: "8px",
          },
        }}
      />
    </Provider>
  </React.StrictMode>
);
