import { createAsyncThunk } from "@reduxjs/toolkit";
import { login } from "../Reducers/AuthReducer";
import api from "../../utils/api";
import { toast } from "sonner";

type signupData = {
    name: string,
    emailId: string,
    password: string
}


const signupAsync = createAsyncThunk<boolean, signupData>(
    "auth/signupAsync",
    async function (payload, { dispatch }) {
        try {
            let response = await api.post("/auth/signup", payload)

            if (response.status == 200 || response.status == 201) {
                dispatch(login(response.data));
                toast.success("Account created successfully!");
                return true;
            } else {
                toast.error(response.data?.message || "Account creation failed. Please try again.");
                return false;
            }
        }
        catch (error) {
            toast.error("Account creation failed. Please try again.");
            return false;
        }
    }
)

export default signupAsync;