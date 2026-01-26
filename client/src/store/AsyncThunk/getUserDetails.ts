import { createAsyncThunk } from "@reduxjs/toolkit";
import { login } from "../Reducers/AuthReducer";
import api from "../../utils/api";

const getUserDetails = createAsyncThunk<boolean, void>(
    "auth/getUserDetails",
    async function (payload, { dispatch }) {
        try {
            const response = await api.get("/auth/me", { withCredentials: true });

            if (response.status == 200) {
                dispatch(login(response.data));
                return true
            }
            else {
                return false;
            }
        } catch (error) {
            console.log(error);
            return false;
        }
    }
)

export default getUserDetails;