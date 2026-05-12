import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import api from "../api/axiosInstance";

export const fetchPending = createAsyncThunk("pending/fetch", async (status = "pending") => {
  const res = await api.get(`/pending?status=${status}`);
  return res.data;
});

export const approveRoute = createAsyncThunk("pending/approve", async (id) => {
  const res = await api.post(`/pending/${id}/approve`);
  return { id, route: res.data.route };
});

export const rejectRoute = createAsyncThunk("pending/reject", async ({ id, note }) => {
  const res = await api.post(`/pending/${id}/reject`, { note });
  return { id, pending: res.data.pending };
});

const pendingSlice = createSlice({
  name: "pending",
  initialState: {
    pending: [],
    loading: false,
    error: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchPending.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchPending.fulfilled, (state, action) => {
        state.pending = action.payload;
        state.loading = false;
      })
      .addCase(fetchPending.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
      })
      .addCase(approveRoute.fulfilled, (state, action) => {
        state.pending = state.pending.filter(p => p._id !== action.payload.id);
      })
      .addCase(rejectRoute.fulfilled, (state, action) => {
        state.pending = state.pending.filter(p => p._id !== action.payload.id);
      });
  },
});

export default pendingSlice.reducer;
