import { createSlice } from "@reduxjs/toolkit";

const initialAuthState = {
  isLoggedIn: false,
  userId: "",
  name: "",
  emailId: "",
  token: "",
  channelPictureUrl: "",
};

const authSlice = createSlice({
  name: "auth",
  initialState: initialAuthState,
  reducers: {
    login(state, action) {
      state.isLoggedIn = true;
      state.userId = action.payload.userId;
      state.name = action.payload.name;
      state.emailId = action.payload.emailId;
      state.token = action.payload.token;
      state.channelPictureUrl = action.payload.channelPictureUrl;
    },
    logout(state, action) {
      state.isLoggedIn = false;
      state.userId = "";
      state.name = "";
      state.emailId = "";
      state.token = "";
      state.channelPictureUrl = "";
    },
  },
});

export const { login, logout } = authSlice.actions;
export default authSlice.reducer;
