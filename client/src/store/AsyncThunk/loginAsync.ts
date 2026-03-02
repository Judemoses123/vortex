import { createAsyncThunk } from "@reduxjs/toolkit";
import { login } from "../Reducers/AuthReducer";
import api from "../../utils/api";
import { toast } from "sonner";

type loginData = {
    emailId: string,
    password: string
}

const loginAsync = createAsyncThunk<boolean, loginData>(
    "auth/loginAsync",
    async (payload, { dispatch }) => {
        try {
            let response = await api.post("/auth/login", payload)


            if (response.status == 200 || response.status == 201) {
                dispatch(login(response.data));
                toast.success("Logged in successfully!");
                return true;
            }
            else {
                toast.error(response.data?.message || "Login failed. Please check your credentials.");
                return false;
            }
        }
        catch (error) {
            toast.error("Login failed. Please check your credentials.");
            return false;
        }
    }
)

export default loginAsync;