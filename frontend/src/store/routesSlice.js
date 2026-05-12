import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import api from "../api/axiosInstance";

export const fetchRoutes = createAsyncThunk("routes/fetch", async ({ page = 1, search = "" }) => {
  const res = await api.get(`/routes?page=${page}&search=${search}`);
  return res.data;
});

export const createRoute = createAsyncThunk("routes/create", async (data) => {
  const res = await api.post("/routes", data);
  return res.data;
});

export const updateRoute = createAsyncThunk("routes/update", async ({ id, data }) => {
  const res = await api.put(`/routes/${id}`, data);
  return res.data;
});

export const deleteRoute = createAsyncThunk("routes/delete", async (id) => {
  await api.delete(`/routes/${id}`);
  return id;
});

const routesSlice = createSlice({
  name: "routes",
  initialState: {
    routes: [],
    total: 0,
    page: 1,
    pages: 1,
    loading: false,
    error: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchRoutes.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchRoutes.fulfilled, (state, action) => {
        state.routes = action.payload.routes;
        state.total = action.payload.total;
        state.page = action.payload.page;
        state.pages = action.payload.pages;
        state.loading = false;
      })
      .addCase(fetchRoutes.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
      })
      .addCase(createRoute.fulfilled, (state, action) => {
        state.routes.unshift(action.payload);
        state.total += 1;
      })
      .addCase(updateRoute.fulfilled, (state, action) => {
        const idx = state.routes.findIndex(r => r._id === action.payload._id);
        if (idx !== -1) state.routes[idx] = action.payload;
      })
      .addCase(deleteRoute.fulfilled, (state, action) => {
        state.routes = state.routes.filter(r => r._id !== action.payload);
        state.total -= 1;
      });
  },
});

export default routesSlice.reducer;
