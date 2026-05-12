import { configureStore } from "@reduxjs/toolkit";
import authReducer from "./authSlice";
import routesReducer from "./routesSlice";
import pendingReducer from "./pendingSlice";

const store = configureStore({
  reducer: {
    auth: authReducer,
    routes: routesReducer,
    pending: pendingReducer,
  },
});

export default store;
